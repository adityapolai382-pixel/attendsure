import 'server-only';
import { and, eq, gte, lt, sql } from 'drizzle-orm';
import { randomId, sha256Hex } from '@/lib/protocol';
import type { DB, Executor } from '../db';
import { attendanceMarks, classes, disputes, enrollments, guardianSummaries, institutions, sessions, students } from '../db/schema';
import { decryptField, newSecretToken } from '../crypto';
import { fail } from '../http';
import { env } from '../env';
import { DEMO_GUARDIAN_TOKEN } from '../demo-accounts';
import { notifier } from '../notify';
import { rateLimit } from '../rate-limit';

/**
 * The citizen audit. Once a month every guardian gets an SMS with what the school recorded
 * for their child, and a link to confirm it or say it's wrong. Disputes go to the district
 * auditor, never back to the school that produced the number.
 */

export function monthBounds(month: string): { start: Date; end: Date } {
  const [y, m] = month.split('-').map(Number);
  // IST midnight boundaries
  return { start: new Date(Date.UTC(y, m - 1, 1) - 5.5 * 3600_000), end: new Date(Date.UTC(y, m, 1) - 5.5 * 3600_000) };
}

export function monthLabel(month: string, locale = 'en-IN'): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export async function createMonthlySummaries(
  db: DB,
  opts: { institutionId: string; month: string; origin: string; fixedTokens?: Record<string, string> },
) {
  const { start, end } = monthBounds(opts.month);
  const rows = await db
    .select({
      studentId: students.id,
      name: students.name,
      phoneEnc: students.guardianPhoneEnc,
      present: sql<number>`count(*) filter (where ${attendanceMarks.status} = 'present')`.mapWith(Number),
      days: sql<number>`count(*)`.mapWith(Number),
    })
    .from(students)
    .innerJoin(enrollments, eq(enrollments.studentId, students.id))
    .innerJoin(classes, and(eq(classes.id, enrollments.classId), eq(classes.mode, 'school')))
    .innerJoin(sessions, and(eq(sessions.classId, classes.id), eq(sessions.status, 'sealed')))
    .innerJoin(attendanceMarks, and(eq(attendanceMarks.sessionId, sessions.id), eq(attendanceMarks.studentId, students.id)))
    .where(and(eq(students.institutionId, opts.institutionId), gte(sessions.openedAt, start), lt(sessions.openedAt, end)))
    .groupBy(students.id, students.name, students.guardianPhoneEnc);

  const send = notifier(db);
  let created = 0;
  for (const r of rows) {
    if (!r.phoneEnc) continue;
    const token = opts.fixedTokens?.[r.studentId] ?? newSecretToken(18);
    const inserted = await db
      .insert(guardianSummaries)
      .values({
        id: `gs_${randomId(10)}`,
        studentId: r.studentId,
        month: opts.month,
        daysPresent: r.present,
        schoolDays: r.days,
        mealsServed: r.present, // a meal is served to every child marked present
        tokenHash: await sha256Hex(token),
        expiresAt: new Date(end.getTime() + 31 * 86400_000),
      })
      .onConflictDoNothing()
      .returning({ id: guardianSummaries.id });
    if (!inserted.length) continue;
    created++;
    const phone = await decryptField('guardian_phone', r.phoneEnc, `guardian_phone:${r.studentId}`);
    const first = r.name.split(' ')[0];
    await send.sms(
      phone,
      `Upasthiti: In ${monthLabel(opts.month)}, ${first} was present ${r.present} of ${r.days} school days and got ${r.present} mid-day meals. Is this right? ${opts.origin}/g/${token}`,
    );
  }
  return { created };
}

export async function summaryByToken(db: Executor, token: string) {
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(token)) return null;
  const [row] = await db
    .select({
      summary: guardianSummaries,
      childName: students.name,
      guardianName: students.guardianName,
      school: institutions.name,
    })
    .from(guardianSummaries)
    .innerJoin(students, eq(students.id, guardianSummaries.studentId))
    .innerJoin(institutions, eq(institutions.id, students.institutionId))
    .where(eq(guardianSummaries.tokenHash, await sha256Hex(token)));
  if (!row || row.summary.expiresAt < new Date()) return null;
  return row;
}

export async function respondToSummary(
  db: DB,
  opts: {
    token: string;
    ip: string;
    action: 'confirm' | 'dispute';
    reason?: 'absent_marked_present' | 'meals_not_received' | 'other';
    details?: string;
  },
) {
  await rateLimit(db, `guardian:${opts.ip}`, 20, 3600);
  const row = await summaryByToken(db, opts.token);
  if (!row) fail(404, 'link_expired', 'This link has expired or is not valid.');
  // The demo link can be answered repeatedly so every visitor can try it.
  const demoLink = env.demoMode && opts.token === DEMO_GUARDIAN_TOKEN;
  if (row.summary.status !== 'pending' && !demoLink) {
    fail(409, 'already_answered', 'You have already answered for this month. Thank you.');
  }
  return db.transaction(async (tx) => {
    await tx
      .update(guardianSummaries)
      .set({ status: opts.action === 'confirm' ? 'confirmed' : 'disputed', respondedAt: new Date() })
      .where(eq(guardianSummaries.id, row.summary.id));
    if (opts.action === 'confirm') return { reference: null };
    const [stu] = await tx.select({ institutionId: students.institutionId }).from(students).where(eq(students.id, row.summary.studentId));
    const id = `AUD-${randomId(6).toUpperCase()}`;
    await tx.insert(disputes).values({
      id,
      summaryId: row.summary.id,
      institutionId: stu.institutionId,
      reason: opts.reason ?? 'other',
      details: opts.details?.trim().slice(0, 500) || null,
    });
    return { reference: id };
  });
}
