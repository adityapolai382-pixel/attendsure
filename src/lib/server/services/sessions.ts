import 'server-only';
import { and, asc, eq, gt, inArray, or, sql } from 'drizzle-orm';
import * as P from '@/lib/protocol';
import type { DB, Executor, Tx } from '../db';
import {
  attendanceEvents,
  attendanceMarks,
  classes,
  dailyCounts,
  devices,
  enrollments,
  institutions,
  serverKeys,
  sessions,
  students,
} from '../db/schema';
import { fail } from '../http';
import { getSealKey, getTeacherKey, signWithSealKey } from '../keys';

export type SessionRow = typeof sessions.$inferSelect;

/** How long after closing a class we still accept check-ins that were queued offline. */
export const SYNC_WINDOW_HOURS = 72;

export function istDay(ms: number): string {
  return new Date(ms + 5.5 * 3600_000).toISOString().slice(0, 10);
}

export function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code === '23505' || e?.cause?.code === '23505';
}

async function lockSession(tx: Tx, id: string): Promise<SessionRow> {
  const [s] = await tx.select().from(sessions).where(eq(sessions.id, id)).for('update');
  if (!s) fail(404, 'session_not_found', 'This class session does not exist.');
  return s;
}

interface AppendInput {
  type: P.EventType;
  subjectId?: string | null;
  deviceId?: string | null;
  actorId?: string | null;
  payload: Record<string, unknown>;
  now: number;
}

/** The only way anything is written to a session's history. Caller must hold the row lock. */
async function append(tx: Tx, s: SessionRow, e: AppendInput): Promise<P.ChainEvent> {
  const body: P.EventBody = {
    seq: s.headSeq + 1,
    type: e.type,
    sessionId: s.id,
    subjectId: e.subjectId ?? null,
    deviceId: e.deviceId ?? null,
    actorId: e.actorId ?? null,
    at: new Date(e.now).toISOString(),
    payload: e.payload,
  };
  const hash = await P.hashEvent(s.headHash, body);
  const event: P.ChainEvent = { ...body, prevHash: s.headHash, hash };
  await tx.insert(attendanceEvents).values(event);
  await tx.update(sessions).set({ headSeq: body.seq, headHash: hash }).where(eq(sessions.id, s.id));
  s.headSeq = body.seq;
  s.headHash = hash;
  return event;
}

export async function sessionKeyFor(db: Executor, s: Pick<SessionRow, 'id' | 'teacherId'>): Promise<Uint8Array> {
  return P.deriveSessionKey(await getTeacherKey(db, s.teacherId), s.id);
}

// ---------------------------------------------------------------- open

export async function openSession(
  db: DB,
  opts: { teacherId: string; classId: string; now?: number; slotSeconds?: number },
): Promise<SessionRow> {
  const now = opts.now ?? Date.now();
  const slotSeconds = opts.slotSeconds ?? P.DEFAULT_SLOT_SECONDS;
  const [cls] = await db.select().from(classes).where(eq(classes.id, opts.classId));
  if (!cls || cls.teacherId !== opts.teacherId) fail(404, 'class_not_found', 'Class not found.');

  const [existing] = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.classId, cls.id), eq(sessions.status, 'open')))
    .limit(1);
  if (existing) return existing; // resuming is idempotent

  const enrolled = await db.$count(enrollments, eq(enrollments.classId, cls.id));
  const id = P.randomId(10);
  const saltHex = P.toHex(P.randomBytes(16));
  const sampleCommit = await P.commitToSalt(saltHex);
  const openedSlot = P.slotAt(now, slotSeconds);
  await getTeacherKey(db, opts.teacherId); // make sure the root key exists outside the transaction

  try {
    return await db.transaction(async (tx) => {
      await tx.insert(sessions).values({
        id,
        classId: cls.id,
        teacherId: opts.teacherId,
        mode: cls.mode,
        status: 'open',
        slotSeconds,
        openedAt: new Date(now),
        openedSlot,
        saltHex,
        sampleCommit,
        headSeq: 0,
        headHash: P.GENESIS_HASH,
        enrolledCount: enrolled,
      });
      const s = await lockSession(tx, id);
      await append(tx, s, {
        type: 'open',
        actorId: opts.teacherId,
        now,
        payload: { classId: cls.id, mode: cls.mode, slotSeconds, sampleCommit, enrolled, openedSlot },
      });
      return s;
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      const [s] = await db
        .select()
        .from(sessions)
        .where(and(eq(sessions.classId, cls.id), eq(sessions.status, 'open')));
      if (s) return s;
    }
    throw err;
  }
}

// ---------------------------------------------------------------- claims

export interface ClaimInput {
  userId: string;
  studentId: string;
  sessionId: string;
  deviceId: string;
  slot: number;
  token: string;
  nonce: string;
  deviceTime: string;
  signature: string;
  /** Signed while offline and sent later from the phone's queue. */
  deferred: boolean;
  now?: number;
}

export interface ClaimResult {
  seq: number;
  hash: string;
  at: string;
  deferred: boolean;
  late: boolean;
}

/** Freshness rules depend on the session state, so they're checked again under the lock. */
function timing(s: SessionRow, c: ClaimInput, now: number): { late: boolean; lag: number } {
  const current = P.slotAt(now, s.slotSeconds);
  if (c.slot < s.openedSlot) fail(400, 'invalid_code', 'This code is from before the class started.');
  if (c.slot > current + 1) fail(400, 'invalid_code', "This code isn't valid yet. Check that your phone's clock is right.");
  const lag = current - c.slot;
  if (s.status === 'open') {
    if (!c.deferred && lag > P.MAX_ONLINE_LAG_SLOTS) {
      fail(410, 'code_expired', 'Codes change every 10 seconds, so a forwarded or old one stops working. Scan the screen again.');
    }
    return { late: false, lag };
  }
  const inWindow =
    c.deferred && s.closedSlot != null && c.slot <= s.closedSlot && !!s.syncDeadline && now <= s.syncDeadline.getTime();
  if (!inWindow) fail(409, 'session_closed', 'Check-in for this class has closed.');
  return { late: true, lag };
}

export async function submitClaim(db: DB, c: ClaimInput): Promise<ClaimResult> {
  const now = c.now ?? Date.now();
  const [s] = await db.select().from(sessions).where(eq(sessions.id, c.sessionId));
  if (!s) fail(404, 'session_not_found', "This code isn't for a class we know about.");
  if (s.mode !== 'college') fail(400, 'wrong_mode', 'This class takes attendance by register, not check-in.');
  timing(s, c, now);

  const [enrolled] = await db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.classId, s.classId), eq(enrollments.studentId, c.studentId)));
  if (!enrolled) fail(403, 'not_enrolled', "You're not on the roll for this class.");

  const [device] = await db
    .select()
    .from(devices)
    .where(and(eq(devices.id, c.deviceId), eq(devices.studentId, c.studentId), eq(devices.status, 'active')));
  if (!device) fail(403, 'device_not_registered', "This phone isn't your registered check-in device.");

  const expected = await P.rotatingToken(await sessionKeyFor(db, s), c.slot);
  if (!P.timingSafeEqual(expected, c.token)) {
    fail(400, 'invalid_code', "That code wasn't produced by this class's screen.");
  }

  const fields: P.ClaimFields = {
    sessionId: s.id,
    studentId: c.studentId,
    deviceId: c.deviceId,
    slot: c.slot,
    token: c.token,
    nonce: c.nonce,
    deviceTime: c.deviceTime,
  };
  if (!(await P.verifyClaim(device.publicKeyJwk, fields, c.signature))) {
    fail(401, 'bad_signature', "Your phone's signature didn't verify. Try setting up this phone again.");
  }

  try {
    return await db.transaction(async (tx) => {
      const locked = await lockSession(tx, s.id);
      const { late, lag } = timing(locked, c, now);
      const [dup] = await tx
        .select({ seq: attendanceEvents.seq })
        .from(attendanceEvents)
        .where(
          and(
            eq(attendanceEvents.sessionId, s.id),
            eq(attendanceEvents.type, 'claim'),
            or(eq(attendanceEvents.subjectId, c.studentId), eq(attendanceEvents.deviceId, c.deviceId)),
          ),
        )
        .limit(1);
      if (dup) fail(409, 'already_checked_in', "You're already marked present for this class.");

      const ev = await append(tx, locked, {
        type: 'claim',
        subjectId: c.studentId,
        deviceId: c.deviceId,
        actorId: c.userId,
        now,
        payload: {
          slot: c.slot,
          token: c.token,
          nonce: c.nonce,
          deviceTime: c.deviceTime,
          signature: c.signature,
          lagSlots: lag,
          deferred: c.deferred,
          late,
        },
      });
      const mark = {
        status: 'present' as const,
        confidence: late ? 50 : c.deferred ? 60 : 90,
        deferred: c.deferred,
        late,
        // Claims that couldn't prove freshness are always checked, so offline isn't a loophole.
        sampled: late,
        checkedInAt: new Date(now),
        sourceSeq: ev.seq,
      };
      await tx
        .insert(attendanceMarks)
        .values({ sessionId: s.id, studentId: c.studentId, ...mark })
        .onConflictDoUpdate({ target: [attendanceMarks.sessionId, attendanceMarks.studentId], set: mark });
      await tx
        .update(sessions)
        .set({ presentCount: sql`${sessions.presentCount} + 1` })
        .where(eq(sessions.id, s.id));
      return { seq: ev.seq, hash: ev.hash, at: ev.at, deferred: c.deferred, late };
    });
  } catch (err) {
    if (isUniqueViolation(err)) fail(409, 'already_checked_in', "You're already marked present for this class.");
    throw err;
  }
}

// ---------------------------------------------------------------- seal

interface SealInput {
  sample: string[];
  deferred: string[];
  presentCount: number;
  now: number;
  actorId: string;
}

async function sealInTx(tx: Tx, s: SessionRow, input: SealInput) {
  const closedSlot = P.slotAt(input.now, s.slotSeconds);
  const base = {
    root: s.headHash,
    count: s.headSeq,
    saltHex: s.saltHex,
    sample: [...input.sample].sort(),
    deferred: [...input.deferred].sort(),
    presentCount: input.presentCount,
    enrolled: s.enrolledCount,
    closedSlot,
  };
  const { keyId, signature } = await signWithSealKey(tx, P.sealMessage(s.id, base));
  const ev = await append(tx, s, { type: 'seal', actorId: input.actorId, now: input.now, payload: { ...base, keyId, signature } });

  const roster = await tx
    .select({ id: enrollments.studentId })
    .from(enrollments)
    .where(eq(enrollments.classId, s.classId));
  const marked = new Set(
    (await tx.select({ id: attendanceMarks.studentId }).from(attendanceMarks).where(eq(attendanceMarks.sessionId, s.id))).map(
      (r) => r.id,
    ),
  );
  const absent = roster.filter((r) => !marked.has(r.id));
  if (absent.length) {
    await tx.insert(attendanceMarks).values(
      absent.map((r) => ({ sessionId: s.id, studentId: r.id, status: 'absent' as const, confidence: 100, sourceSeq: ev.seq })),
    );
  }
  const toCheck = [...base.sample, ...base.deferred];
  if (toCheck.length) {
    await tx
      .update(attendanceMarks)
      .set({ sampled: true })
      .where(and(eq(attendanceMarks.sessionId, s.id), inArray(attendanceMarks.studentId, toCheck)));
  }
  await tx
    .update(sessions)
    .set({
      status: 'sealed',
      closedAt: new Date(input.now),
      closedSlot,
      sealedRoot: base.root,
      presentCount: input.presentCount,
      syncDeadline: new Date(input.now + SYNC_WINDOW_HOURS * 3600_000),
    })
    .where(eq(sessions.id, s.id));
  return { root: base.root, sample: base.sample, deferred: base.deferred, presentCount: input.presentCount, seq: ev.seq };
}

export async function closeSession(db: DB, opts: { teacherId: string; sessionId: string; now?: number }) {
  const now = opts.now ?? Date.now();
  await getSealKey(db); // create the signing key outside the transaction if it doesn't exist yet
  return db.transaction(async (tx) => {
    const s = await lockSession(tx, opts.sessionId);
    if (s.teacherId !== opts.teacherId) fail(403, 'forbidden', 'Only the teacher running this class can close it.');
    if (s.status !== 'open') fail(409, 'already_sealed', 'This class is already closed.');
    if (s.mode !== 'college') fail(400, 'wrong_mode', 'Submit the register to close a school session.');

    const claims = await tx
      .select({ subjectId: attendanceEvents.subjectId, payload: attendanceEvents.payload })
      .from(attendanceEvents)
      .where(and(eq(attendanceEvents.sessionId, s.id), eq(attendanceEvents.type, 'claim')));
    const onTime = claims.filter((c) => !c.payload.deferred).map((c) => c.subjectId!);
    const deferred = claims.filter((c) => c.payload.deferred).map((c) => c.subjectId!);
    const sample = await P.drawSample(s.headHash, s.saltHex, onTime, P.sampleSize(onTime.length));
    return sealInTx(tx, s, { sample, deferred, presentCount: claims.length, now, actorId: opts.teacherId });
  });
}

// ---------------------------------------------------------------- spot checks

export async function recordSpotCheck(
  db: DB,
  opts: { teacherId: string; sessionId: string; studentId: string; result: 'present' | 'absent'; now?: number },
) {
  const now = opts.now ?? Date.now();
  return db.transaction(async (tx) => {
    const s = await lockSession(tx, opts.sessionId);
    if (s.teacherId !== opts.teacherId) fail(403, 'forbidden', 'Only the teacher running this class can record checks.');
    if (s.status !== 'sealed') fail(409, 'not_sealed', 'Close check-in before running the spot-check.');
    const [mark] = await tx
      .select()
      .from(attendanceMarks)
      .where(and(eq(attendanceMarks.sessionId, s.id), eq(attendanceMarks.studentId, opts.studentId)));
    if (!mark || !mark.sampled) fail(400, 'not_selected', 'This student was not selected for a check.');
    if (mark.checkResult) fail(409, 'already_checked', 'A result is already recorded for this student.');
    const reason = mark.late ? 'late' : mark.deferred ? 'deferred' : 'sample';
    const ev = await append(tx, s, {
      type: 'spot_check',
      subjectId: opts.studentId,
      actorId: opts.teacherId,
      now,
      payload: { result: opts.result, reason },
    });
    if (opts.result === 'present') {
      await tx
        .update(attendanceMarks)
        .set({ checkResult: 'present', confidence: 100, sourceSeq: ev.seq })
        .where(and(eq(attendanceMarks.sessionId, s.id), eq(attendanceMarks.studentId, opts.studentId)));
    } else {
      await tx
        .update(attendanceMarks)
        .set({ checkResult: 'absent', status: 'flagged', confidence: 0, sourceSeq: ev.seq })
        .where(and(eq(attendanceMarks.sessionId, s.id), eq(attendanceMarks.studentId, opts.studentId)));
      await tx
        .update(sessions)
        .set({ presentCount: sql`${sessions.presentCount} - 1` })
        .where(eq(sessions.id, s.id));
    }
    return { seq: ev.seq };
  });
}

/** Used by the appeals flow: a correction is a new, attributed event, never an edit. */
export async function appendCorrection(
  tx: Tx,
  opts: { sessionId: string; studentId: string; to: 'present' | 'absent'; reason: string; actorId: string; appealId: string; now: number },
) {
  const s = await lockSession(tx, opts.sessionId);
  const [mark] = await tx
    .select()
    .from(attendanceMarks)
    .where(and(eq(attendanceMarks.sessionId, s.id), eq(attendanceMarks.studentId, opts.studentId)));
  if (!mark) fail(404, 'mark_not_found', 'No attendance record to correct.');
  const ev = await append(tx, s, {
    type: 'correction',
    subjectId: opts.studentId,
    actorId: opts.actorId,
    now: opts.now,
    payload: { from: mark.status, to: opts.to, reason: opts.reason, appealId: opts.appealId },
  });
  await tx
    .update(attendanceMarks)
    .set({ status: opts.to, corrected: true, confidence: 80, sourceSeq: ev.seq })
    .where(and(eq(attendanceMarks.sessionId, s.id), eq(attendanceMarks.studentId, opts.studentId)));
  if (mark.status !== 'present' && opts.to === 'present') {
    await tx
      .update(sessions)
      .set({ presentCount: sql`${sessions.presentCount} + 1` })
      .where(eq(sessions.id, s.id));
  }
  return ev;
}

// ---------------------------------------------------------------- school register

export async function submitRegister(
  db: DB,
  opts: {
    teacherId: string;
    sessionId: string;
    headcount: number;
    absentIds: string[];
    meals: number;
    note?: string;
    now?: number;
  },
) {
  const now = opts.now ?? Date.now();
  await getSealKey(db);
  return db.transaction(async (tx) => {
    const s = await lockSession(tx, opts.sessionId);
    if (s.teacherId !== opts.teacherId) fail(403, 'forbidden', 'Only the class teacher can submit this register.');
    if (s.status !== 'open') fail(409, 'already_sealed', 'This register is already submitted.');
    if (s.mode !== 'school') fail(400, 'wrong_mode', 'This class uses phone check-in.');

    const roster = (
      await tx.select({ id: enrollments.studentId }).from(enrollments).where(eq(enrollments.classId, s.classId))
    ).map((r) => r.id);
    const rosterSet = new Set(roster);
    const absent = Array.from(new Set(opts.absentIds)).sort();
    if (absent.some((id) => !rosterSet.has(id))) fail(400, 'unknown_student', 'A child marked absent is not on this roll.');
    const absentSet = new Set(absent);
    const present = roster.filter((id) => !absentSet.has(id));
    const reconciled = Math.abs(present.length - opts.headcount) <= 2;
    if (!reconciled && !opts.note?.trim()) {
      fail(
        422,
        'count_mismatch',
        `You marked ${present.length} present but counted ${opts.headcount} heads. Recount, or add a note explaining the difference.`,
      );
    }
    if (opts.meals > present.length) fail(422, 'meals_exceed_present', "Meals served can't be more than the children present.");

    const ev = await append(tx, s, {
      type: 'register',
      actorId: opts.teacherId,
      now,
      payload: {
        headcount: opts.headcount,
        presentCount: present.length,
        absent,
        meals: opts.meals,
        reconciled,
        note: opts.note?.trim() || null,
      },
    });
    if (roster.length) {
      await tx.insert(attendanceMarks).values(
        roster.map((id) => ({
          sessionId: s.id,
          studentId: id,
          status: absentSet.has(id) ? ('absent' as const) : ('present' as const),
          confidence: reconciled ? 85 : 60,
          checkedInAt: absentSet.has(id) ? null : new Date(now),
          sourceSeq: ev.seq,
        })),
      );
    }
    const sealed = await sealInTx(tx, s, { sample: [], deferred: [], presentCount: present.length, now, actorId: opts.teacherId });

    const [cls] = await tx.select().from(classes).where(eq(classes.id, s.classId));
    const row = {
      enrolled: roster.length,
      reported: present.length,
      headcount: opts.headcount,
      source: 'register' as const,
    };
    await tx
      .insert(dailyCounts)
      .values({ id: `dc_${P.randomId(12)}`, institutionId: cls.institutionId, classLabel: cls.code, day: istDay(now), ...row })
      .onConflictDoUpdate({ target: [dailyCounts.institutionId, dailyCounts.classLabel, dailyCounts.day], set: row });
    return { ...sealed, reconciled, meals: opts.meals };
  });
}

// ---------------------------------------------------------------- reads

export async function getSession(db: Executor, id: string) {
  const [row] = await db
    .select({ session: sessions, cls: classes })
    .from(sessions)
    .innerJoin(classes, eq(classes.id, sessions.classId))
    .where(eq(sessions.id, id));
  return row ?? null;
}

export async function liveView(db: Executor, sessionId: string, sinceSeq: number) {
  const [s] = await db.select().from(sessions).where(eq(sessions.id, sessionId));
  if (!s) fail(404, 'session_not_found', 'Session not found.');
  const rows = await db
    .select({
      seq: attendanceEvents.seq,
      at: attendanceEvents.at,
      studentId: attendanceEvents.subjectId,
      payload: attendanceEvents.payload,
      name: students.name,
      rollNo: students.rollNo,
    })
    .from(attendanceEvents)
    .innerJoin(students, eq(students.id, attendanceEvents.subjectId))
    .where(
      and(eq(attendanceEvents.sessionId, sessionId), eq(attendanceEvents.type, 'claim'), gt(attendanceEvents.seq, sinceSeq)),
    )
    .orderBy(asc(attendanceEvents.seq))
    .limit(200);
  return {
    status: s.status,
    presentCount: s.presentCount,
    enrolledCount: s.enrolledCount,
    headSeq: s.headSeq,
    checkIns: rows.map((r) => ({
      seq: r.seq,
      at: r.at,
      studentId: r.studentId!,
      name: r.name,
      rollNo: r.rollNo,
      deferred: !!r.payload.deferred,
      late: !!r.payload.late,
    })),
  };
}

export async function exportSession(db: Executor, sessionId: string): Promise<P.SessionExport> {
  const [row] = await db
    .select({ s: sessions, c: classes, i: institutions })
    .from(sessions)
    .innerJoin(classes, eq(classes.id, sessions.classId))
    .innerJoin(institutions, eq(institutions.id, classes.institutionId))
    .where(eq(sessions.id, sessionId));
  if (!row) fail(404, 'session_not_found', 'Session not found.');
  const events = await db
    .select()
    .from(attendanceEvents)
    .where(eq(attendanceEvents.sessionId, sessionId))
    .orderBy(asc(attendanceEvents.seq));
  const seal = events.find((e) => e.type === 'seal');
  const keyId = seal ? String(seal.payload.keyId) : null;
  const [key] = keyId ? await db.select().from(serverKeys).where(eq(serverKeys.id, keyId)) : [];
  const roster = await db
    .select({ id: students.id, name: students.name, rollNo: students.rollNo, erasedAt: students.erasedAt })
    .from(enrollments)
    .innerJoin(students, eq(students.id, enrollments.studentId))
    .where(eq(enrollments.classId, row.c.id));

  return {
    format: 'upasthiti-session-log/v1',
    exportedAt: new Date().toISOString(),
    session: {
      id: row.s.id,
      classCode: row.c.code,
      classTitle: row.c.title,
      institution: row.i.name,
      mode: row.s.mode,
      slotSeconds: row.s.slotSeconds,
      status: row.s.status,
    },
    events: events.map((e) => ({
      seq: e.seq,
      type: e.type as P.EventType,
      sessionId: e.sessionId,
      subjectId: e.subjectId,
      deviceId: e.deviceId,
      actorId: e.actorId,
      at: e.at,
      payload: e.payload,
      prevHash: e.prevHash,
      hash: e.hash,
    })),
    serverKey: key ? { keyId: key.id, publicJwk: key.publicJwk } : null,
    roster: Object.fromEntries(
      roster.map((r) => [r.id, { name: r.erasedAt ? 'Erased record' : r.name, rollNo: r.erasedAt ? '—' : r.rollNo }]),
    ),
  };
}
