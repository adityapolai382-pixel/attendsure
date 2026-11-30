import 'server-only';
import { createECDH } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import * as P from '@/lib/protocol';
import type { DB } from '../db';
import { attendanceMarks, devices, enrollments, sessions, students } from '../db/schema';
import { keyedBytes } from '../crypto';
import { env } from '../env';
import { fail } from '../http';
import { sessionKeyFor, submitClaim } from './sessions';

/**
 * Simulated classmates for the demo. Their private keys are never stored anywhere: each is
 * re-derived from the server master key and the student id when needed. Their check-ins go
 * through exactly the same verification path as a real phone's.
 */
export const BOT_LABEL = 'Simulated phone (demo)';

const cache = new Map<string, Promise<{ privateKey: CryptoKey; publicJwk: JsonWebKey }>>();

export function botKey(studentId: string) {
  let k = cache.get(studentId);
  if (!k) {
    k = (async () => {
      const d = await keyedBytes('demo-bot-key', studentId);
      const ecdh = createECDH('prime256v1');
      ecdh.setPrivateKey(Buffer.from(d));
      const pub = ecdh.getPublicKey();
      const publicJwk = {
        kty: 'EC',
        crv: 'P-256',
        x: P.toB64url(new Uint8Array(pub.subarray(1, 33))),
        y: P.toB64url(new Uint8Array(pub.subarray(33, 65))),
      };
      const privateKey = await crypto.subtle.importKey('jwk', { ...publicJwk, d: P.toB64url(d) }, P.ECDSA, false, ['sign']);
      return { privateKey, publicJwk };
    })();
    cache.set(studentId, k);
  }
  return k;
}

export async function botClaim(
  db: DB,
  opts: { session: { id: string; teacherId: string; slotSeconds: number }; studentId: string; userId: string; deviceId: string; at: number; deferred?: boolean; now: number },
) {
  const slot = P.slotAt(opts.at, opts.session.slotSeconds);
  const token = await P.rotatingToken(await sessionKeyFor(db, opts.session), slot);
  const fields: P.ClaimFields = {
    sessionId: opts.session.id,
    studentId: opts.studentId,
    deviceId: opts.deviceId,
    slot,
    token,
    nonce: P.toB64url(P.randomBytes(12)),
    deviceTime: new Date(opts.at).toISOString(),
  };
  const { privateKey } = await botKey(opts.studentId);
  const signature = await P.signClaim(privateKey, fields);
  return submitClaim(db, { ...fields, userId: opts.userId, signature, deferred: !!opts.deferred, now: opts.now });
}

/** "Simulate classmates" button: a few more simulated phones check in on each call. */
export async function simulateCheckIns(db: DB, opts: { sessionId: string; teacherId: string; batch?: number }) {
  if (!env.demoMode) fail(404, 'not_found', 'Not found.');
  const [s] = await db.select().from(sessions).where(eq(sessions.id, opts.sessionId));
  if (!s || s.teacherId !== opts.teacherId) fail(404, 'session_not_found', 'Session not found.');
  if (s.status !== 'open' || s.mode !== 'college') fail(409, 'not_open', 'This session is not taking check-ins.');

  const roster = await db
    .select({ studentId: students.id, userId: students.userId, deviceId: devices.id })
    .from(enrollments)
    .innerJoin(students, eq(students.id, enrollments.studentId))
    .innerJoin(devices, and(eq(devices.studentId, students.id), eq(devices.status, 'active'), eq(devices.label, BOT_LABEL)))
    .where(eq(enrollments.classId, s.classId));
  const done = new Set(
    (await db.select({ id: attendanceMarks.studentId }).from(attendanceMarks).where(eq(attendanceMarks.sessionId, s.id))).map(
      (r) => r.id,
    ),
  );
  // About 85% of the class turns up; who does is stable per session.
  const coming = [];
  for (const r of roster) {
    if (done.has(r.studentId) || !r.userId) continue;
    const h = P.fromHex((await P.sha256Hex(`${s.id}|${r.studentId}`)).slice(0, 8));
    if (new DataView(h.buffer).getUint32(0) / 2 ** 32 < 0.85) coming.push(r);
  }
  const batch = coming.slice(0, opts.batch ?? 5);
  const now = Date.now();
  for (const r of batch) {
    await botClaim(db, { session: s, studentId: r.studentId, userId: r.userId!, deviceId: r.deviceId, at: now, now });
  }
  return { added: batch.length, remaining: coming.length - batch.length };
}
