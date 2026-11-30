import { beforeAll, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import * as P from '@/lib/protocol';
import { connect, type DB } from '@/lib/server/db';
import { classes, devices, enrollments, institutions, students, users } from '@/lib/server/db/schema';
import {
  closeSession,
  exportSession,
  openSession,
  recordSpotCheck,
  sessionKeyFor,
  submitClaim,
  submitRegister,
  type SessionRow,
} from '@/lib/server/services/sessions';

let db: DB;
const T0 = Date.UTC(2026, 10, 30, 4, 0, 0); // 09:30 IST
const N = 12;
const kids: { studentId: string; userId: string; deviceId: string; keys: CryptoKeyPair }[] = [];

beforeAll(async () => {
  db = await connect('memory://');
  await db.insert(institutions).values([
    { id: 'inst_c', name: 'Test College', kind: 'college', district: 'Khordha' },
    { id: 'inst_s', name: 'Test School', kind: 'school', district: 'Khordha' },
  ]);
  await db.insert(users).values([
    { id: 'usr_t', institutionId: 'inst_c', email: 't@test.example', name: 'Teacher', role: 'teacher' },
    { id: 'usr_t2', institutionId: 'inst_s', email: 't2@test.example', name: 'School Teacher', role: 'teacher' },
  ]);
  await db.insert(classes).values([
    { id: 'cls_1', institutionId: 'inst_c', teacherId: 'usr_t', code: 'CS-1', title: 'Testing', mode: 'college', term: 'T' },
    { id: 'cls_s', institutionId: 'inst_s', teacherId: 'usr_t2', code: 'V-A', title: 'Class V', mode: 'school', term: 'T' },
  ]);
  for (let i = 0; i < N; i++) {
    const userId = `usr_s${i}`;
    const studentId = `stu_${String(i).padStart(2, '0')}`;
    const deviceId = `dev_${i}`;
    const keys = await P.generateDeviceKey();
    await db.insert(users).values({ id: userId, institutionId: 'inst_c', email: `s${i}@test.example`, name: `Student ${i}`, role: 'student' });
    await db.insert(students).values({ id: studentId, institutionId: 'inst_c', userId, name: `Student ${i}`, rollNo: `R${i}` });
    await db.insert(enrollments).values({ classId: 'cls_1', studentId });
    await db.insert(devices).values({
      id: deviceId,
      studentId,
      publicKeyJwk: await P.exportPublicJwk(keys.publicKey),
      label: 'Test phone',
      status: 'active',
    });
    kids.push({ studentId, userId, deviceId, keys });
  }
  for (let i = 0; i < 5; i++) {
    await db.insert(students).values({ id: `kid_${i}`, institutionId: 'inst_s', name: `Child ${i}`, rollNo: `K${i}` });
    await db.insert(enrollments).values({ classId: 'cls_s', studentId: `kid_${i}` });
  }
});

async function claimFor(s: SessionRow, kid: (typeof kids)[number], at: number, over: Partial<P.ClaimFields> = {}) {
  const slot = P.slotAt(at, s.slotSeconds);
  const token = await P.rotatingToken(await sessionKeyFor(db, s), slot);
  const fields: P.ClaimFields = {
    sessionId: s.id,
    studentId: kid.studentId,
    deviceId: kid.deviceId,
    slot,
    token,
    nonce: P.toB64url(P.randomBytes(12)),
    deviceTime: new Date(at).toISOString(),
    ...over,
  };
  const signature = await P.signClaim(kid.keys.privateKey, fields);
  return { userId: kid.userId, ...fields, signature, deferred: false };
}

describe('college session: claim → seal → spot-check → export', () => {
  let s: SessionRow;

  it('opens once per class (re-opening resumes the same session)', async () => {
    s = await openSession(db, { teacherId: 'usr_t', classId: 'cls_1', now: T0 });
    const again = await openSession(db, { teacherId: 'usr_t', classId: 'cls_1', now: T0 + 1000 });
    expect(again.id).toBe(s.id);
  });

  it('accepts a fresh, correctly signed claim', async () => {
    const res = await submitClaim(db, { ...(await claimFor(s, kids[0], T0 + 5_000)), now: T0 + 7_000 });
    expect(res.late).toBe(false);
  });

  it('rejects a replay of the same student and a second claim from the same phone', async () => {
    await expect(submitClaim(db, { ...(await claimFor(s, kids[0], T0 + 20_000)), now: T0 + 21_000 })).rejects.toMatchObject({
      code: 'already_checked_in',
    });
  });

  it('rejects a forwarded code that is too old', async () => {
    const c = await claimFor(s, kids[1], T0 + 5_000);
    await expect(submitClaim(db, { ...c, now: T0 + 60_000 })).rejects.toMatchObject({ code: 'code_expired' });
  });

  it('rejects a code that was not produced by this session', async () => {
    const c = await claimFor(s, kids[1], T0 + 30_000, { token: 'AAAAAAAAAAA' });
    await expect(submitClaim(db, { ...c, now: T0 + 31_000 })).rejects.toMatchObject({ code: 'invalid_code' });
  });

  it("rejects a claim signed by someone else's phone", async () => {
    const c = await claimFor(s, kids[1], T0 + 30_000);
    c.signature = await P.signClaim(kids[2].keys.privateKey, { ...c });
    await expect(submitClaim(db, { ...c, now: T0 + 31_000 })).rejects.toMatchObject({ code: 'bad_signature' });
  });

  it('rejects claiming for a friend with my own device id', async () => {
    const c = await claimFor(s, kids[1], T0 + 30_000, { deviceId: kids[2].deviceId });
    await expect(submitClaim(db, { ...c, now: T0 + 31_000 })).rejects.toMatchObject({ code: 'device_not_registered' });
  });

  it('accepts the rest of the class, including one offline (deferred) claim', async () => {
    for (let i = 1; i < N - 2; i++) {
      await submitClaim(db, { ...(await claimFor(s, kids[i], T0 + 40_000 + i * 1000)), now: T0 + 41_000 + i * 1000 });
    }
    const offline = await claimFor(s, kids[N - 2], T0 + 50_000);
    const res = await submitClaim(db, { ...offline, deferred: true, now: T0 + 200_000 });
    expect(res.deferred).toBe(true);
  });

  it('seals: commits to a sample nobody could predict and always checks offline claims', async () => {
    const sealed = await closeSession(db, { teacherId: 'usr_t', sessionId: s.id, now: T0 + 300_000 });
    expect(sealed.presentCount).toBe(N - 1);
    expect(sealed.sample).toHaveLength(1); // 10% of 10 on-time claims
    expect(sealed.deferred).toEqual([kids[N - 2].studentId]);
  });

  it('accepts a late offline claim inside the sync window, refuses a live one', async () => {
    const late = await claimFor(s, kids[N - 1], T0 + 60_000);
    await expect(submitClaim(db, { ...late, now: T0 + 400_000 })).rejects.toMatchObject({ code: 'session_closed' });
    const res = await submitClaim(db, { ...late, deferred: true, now: T0 + 3600_000 });
    expect(res.late).toBe(true);
  });

  it('records spot-check results only for selected students', async () => {
    const exp = await exportSession(db, s.id);
    const seal = exp.events.find((e) => e.type === 'seal')!;
    const picked = (seal.payload.sample as string[])[0];
    const notPicked = kids.map((k) => k.studentId).find((id) => id !== picked && !(seal.payload.deferred as string[]).includes(id))!;
    await recordSpotCheck(db, { teacherId: 'usr_t', sessionId: s.id, studentId: picked, result: 'absent' });
    await expect(
      recordSpotCheck(db, { teacherId: 'usr_t', sessionId: s.id, studentId: notPicked, result: 'present' }),
    ).rejects.toMatchObject({ code: 'not_selected' });
  });

  it('exports a log that verifies end to end, and detects tampering', async () => {
    const exp = await exportSession(db, s.id);
    const report = await P.verifyExport(exp);
    expect(report.valid).toBe(true);
    expect(report.checks.map((c) => c.ok)).toEqual([true, true, true, true, true]);

    const tampered = structuredClone(exp);
    const claim = tampered.events.find((e) => e.type === 'claim')!;
    claim.subjectId = 'stu_99';
    const bad = await P.verifyExport(tampered);
    expect(bad.valid).toBe(false);
    expect(bad.chain).toMatchObject({ ok: false, reason: 'content', seq: claim.seq });
  });

  it('refuses UPDATE, DELETE and TRUNCATE on events at the database level', async () => {
    await expect(db.execute(sql`UPDATE attendance_events SET type = 'claim' WHERE session_id = ${s.id}`)).rejects.toThrow();
    await expect(db.execute(sql`DELETE FROM attendance_events WHERE session_id = ${s.id}`)).rejects.toThrow();
    await expect(db.execute(sql`TRUNCATE attendance_events CASCADE`)).rejects.toThrow();
  });

  it('refuses an inserted row that does not link to its parent', async () => {
    await expect(
      db.execute(
        sql`INSERT INTO attendance_events (session_id, seq, type, at, payload, prev_hash, hash)
            VALUES (${s.id}, 999, 'claim', 'x', '{}'::jsonb, ${'a'.repeat(64)}, ${'b'.repeat(64)})`,
      ),
    ).rejects.toThrow();
  });
});

describe('school register', () => {
  it('refuses a register that disagrees with the headcount unless explained', async () => {
    const s = await openSession(db, { teacherId: 'usr_t2', classId: 'cls_s', now: T0 });
    await expect(
      submitRegister(db, { teacherId: 'usr_t2', sessionId: s.id, headcount: 1, absentIds: ['kid_0'], meals: 4, now: T0 + 60_000 }),
    ).rejects.toMatchObject({ code: 'count_mismatch' });
    const res = await submitRegister(db, {
      teacherId: 'usr_t2',
      sessionId: s.id,
      headcount: 4,
      absentIds: ['kid_0'],
      meals: 4,
      now: T0 + 60_000,
    });
    expect(res.presentCount).toBe(4);
    const report = await P.verifyExport(await exportSession(db, s.id));
    expect(report.valid).toBe(true);
  });
});
