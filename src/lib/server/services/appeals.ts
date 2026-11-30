import 'server-only';
import { and, desc, eq } from 'drizzle-orm';
import { randomId } from '@/lib/protocol';
import type { DB, Executor } from '../db';
import { appeals, attendanceMarks, classes, sessions, students } from '../db/schema';
import { fail } from '../http';
import { appendCorrection, isUniqueViolation } from './sessions';

export async function createAppeal(db: DB, opts: { studentId: string; sessionId: string; reason: string }) {
  const reason = opts.reason.trim();
  if (reason.length < 10) fail(400, 'reason_too_short', 'Please explain what happened in a sentence or two.');
  const [mark] = await db
    .select()
    .from(attendanceMarks)
    .where(and(eq(attendanceMarks.sessionId, opts.sessionId), eq(attendanceMarks.studentId, opts.studentId)));
  if (!mark) fail(404, 'mark_not_found', 'No record for you in this class.');
  if (mark.status === 'present') fail(400, 'already_present', "You're already marked present for this class.");
  const id = `apl_${randomId(10)}`;
  try {
    await db.insert(appeals).values({ id, sessionId: opts.sessionId, studentId: opts.studentId, reason: reason.slice(0, 500) });
  } catch (err) {
    if (isUniqueViolation(err)) fail(409, 'appeal_exists', 'You have already appealed this record.');
    throw err;
  }
  return { id };
}

/**
 * Appeals are decided by the head of department, not the teacher who took the attendance:
 * the person who records a number shouldn't be the one who approves changes to it.
 */
export async function decideAppeal(
  db: DB,
  opts: { adminId: string; institutionId: string; appealId: string; accept: boolean; note: string },
) {
  const note = opts.note.trim();
  if (opts.accept && note.length < 5) fail(400, 'note_required', 'Add a short note explaining the correction.');
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ a: appeals, institutionId: classes.institutionId })
      .from(appeals)
      .innerJoin(sessions, eq(sessions.id, appeals.sessionId))
      .innerJoin(classes, eq(classes.id, sessions.classId))
      .where(eq(appeals.id, opts.appealId))
      .for('update', { of: appeals });
    if (!row || row.institutionId !== opts.institutionId) fail(404, 'appeal_not_found', 'Appeal not found.');
    if (row.a.status !== 'pending') fail(409, 'appeal_decided', 'This appeal was already decided.');
    if (opts.accept) {
      await appendCorrection(tx, {
        sessionId: row.a.sessionId,
        studentId: row.a.studentId,
        to: 'present',
        reason: note,
        actorId: opts.adminId,
        appealId: row.a.id,
        now: Date.now(),
      });
    }
    await tx
      .update(appeals)
      .set({
        status: opts.accept ? 'accepted' : 'rejected',
        decidedBy: opts.adminId,
        decidedAt: new Date(),
        decisionNote: note || null,
      })
      .where(eq(appeals.id, row.a.id));
  });
}

export async function pendingAppeals(db: Executor, institutionId: string) {
  return db
    .select({
      id: appeals.id,
      reason: appeals.reason,
      createdAt: appeals.createdAt,
      studentName: students.name,
      rollNo: students.rollNo,
      classCode: classes.code,
      classTitle: classes.title,
      sessionAt: sessions.openedAt,
      status: attendanceMarks.status,
      checkResult: attendanceMarks.checkResult,
    })
    .from(appeals)
    .innerJoin(students, eq(students.id, appeals.studentId))
    .innerJoin(sessions, eq(sessions.id, appeals.sessionId))
    .innerJoin(classes, eq(classes.id, sessions.classId))
    .innerJoin(
      attendanceMarks,
      and(eq(attendanceMarks.sessionId, appeals.sessionId), eq(attendanceMarks.studentId, appeals.studentId)),
    )
    .where(and(eq(classes.institutionId, institutionId), eq(appeals.status, 'pending')))
    .orderBy(desc(appeals.createdAt));
}
