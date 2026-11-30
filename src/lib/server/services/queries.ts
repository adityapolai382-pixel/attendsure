import 'server-only';
import { and, asc, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import type { Executor } from '../db';
import {
  appeals,
  attendanceEvents,
  attendanceMarks,
  classes,
  disputes,
  enrollments,
  guardianSummaries,
  inspections,
  institutions,
  sessions,
  students,
  users,
} from '../db/schema';

export const THRESHOLD = 0.75;

/**
 * The 75% rule, as a student actually needs it: not just "where am I" but "how many more
 * can I miss". With P planned classes, H held and A attended, the best possible final count
 * is A + (P − H). The student stays eligible while that is at least ⌈0.75·P⌉.
 */
export function eligibility(planned: number, held: number, attended: number) {
  const needed = Math.ceil(THRESHOLD * planned);
  const remaining = Math.max(0, planned - held);
  const canMiss = attended + remaining - needed;
  return {
    percent: held ? attended / held : null,
    canMiss: Math.max(0, canMiss),
    reachable: canMiss >= 0,
    needed,
    remaining,
  };
}

// ---------------------------------------------------------------- teacher

export async function teacherHome(db: Executor, teacherId: string) {
  // Drizzle leaves columns unqualified in single-table selects, so name the outer row explicitly
  // or the correlated subqueries would compare against their own table.
  const outerClassId = sql.raw('"classes"."id"');
  const myClasses = await db
    .select({
      id: classes.id,
      code: classes.code,
      title: classes.title,
      mode: classes.mode,
      enrolled: sql<number>`(select count(*) from ${enrollments} where ${enrollments.classId} = ${outerClassId})`.mapWith(Number),
      held: sql<number>`(select count(*) from ${sessions} where ${sessions.classId} = ${outerClassId} and ${sessions.status} = 'sealed')`.mapWith(Number),
      turnout: sql<number | null>`(select avg(${sessions.presentCount}::float / nullif(${sessions.enrolledCount}, 0)) from ${sessions} where ${sessions.classId} = ${outerClassId} and ${sessions.status} = 'sealed')`,
      openId: sql<string | null>`(select ${sessions.id} from ${sessions} where ${sessions.classId} = ${outerClassId} and ${sessions.status} = 'open' limit 1)`,
    })
    .from(classes)
    .where(eq(classes.teacherId, teacherId))
    .orderBy(asc(classes.code));

  const recent = await db
    .select({
      id: sessions.id,
      openedAt: sessions.openedAt,
      status: sessions.status,
      mode: sessions.mode,
      present: sessions.presentCount,
      enrolled: sessions.enrolledCount,
      code: classes.code,
      title: classes.title,
      flagged: sql<number>`(select count(*) from ${attendanceMarks} where ${attendanceMarks.sessionId} = ${sessions.id} and ${attendanceMarks.status} = 'flagged')`.mapWith(Number),
    })
    .from(sessions)
    .innerJoin(classes, eq(classes.id, sessions.classId))
    .where(eq(sessions.teacherId, teacherId))
    .orderBy(desc(sessions.openedAt))
    .limit(10);

  return { classes: myClasses, recent };
}

export async function sessionRoster(db: Executor, sessionId: string, classId: string) {
  const rows = await db
    .select({
      studentId: students.id,
      name: students.name,
      rollNo: students.rollNo,
      status: attendanceMarks.status,
      sampled: attendanceMarks.sampled,
      checkResult: attendanceMarks.checkResult,
      deferred: attendanceMarks.deferred,
      late: attendanceMarks.late,
      corrected: attendanceMarks.corrected,
      checkedInAt: attendanceMarks.checkedInAt,
    })
    .from(enrollments)
    .innerJoin(students, eq(students.id, enrollments.studentId))
    .leftJoin(attendanceMarks, and(eq(attendanceMarks.sessionId, sessionId), eq(attendanceMarks.studentId, students.id)))
    .where(eq(enrollments.classId, classId));
  // Natural order, so roll 2 comes before roll 10.
  return rows.sort((a, b) => a.rollNo.localeCompare(b.rollNo, 'en', { numeric: true }));
}

/** School mode: who is most likely absent today goes to the top of the roll. */
export async function likelyAbsentFirst(db: Executor, classId: string) {
  const rows = await db
    .select({
      id: students.id,
      name: students.name,
      rollNo: students.rollNo,
      absences: sql<number>`count(*) filter (where ${attendanceMarks.status} = 'absent')`.mapWith(Number),
      days: sql<number>`count(${attendanceMarks.sessionId})`.mapWith(Number),
      absentLast: sql<boolean>`bool_or(${attendanceMarks.status} = 'absent' and ${sessions.openedAt} = (select max(s2.opened_at) from ${sessions} s2 where s2.class_id = ${classId} and s2.status = 'sealed'))`,
    })
    .from(enrollments)
    .innerJoin(students, eq(students.id, enrollments.studentId))
    .leftJoin(attendanceMarks, eq(attendanceMarks.studentId, students.id))
    .leftJoin(sessions, and(eq(sessions.id, attendanceMarks.sessionId), eq(sessions.classId, classId)))
    .where(eq(enrollments.classId, classId))
    .groupBy(students.id, students.name, students.rollNo);
  return rows
    .map((r) => ({ ...r, risk: (r.absentLast ? 0.5 : 0) + (r.days ? r.absences / r.days : 0) }))
    .sort((a, b) => b.risk - a.risk || Number(a.rollNo) - Number(b.rollNo));
}

// ---------------------------------------------------------------- student

export async function studentHome(db: Executor, studentId: string) {
  const perClass = await db
    .select({
      classId: classes.id,
      code: classes.code,
      title: classes.title,
      planned: classes.plannedSessions,
      held: sql<number>`count(${sessions.id})`.mapWith(Number),
      attended: sql<number>`count(*) filter (where ${attendanceMarks.status} = 'present')`.mapWith(Number),
      flagged: sql<number>`count(*) filter (where ${attendanceMarks.status} = 'flagged')`.mapWith(Number),
      checked: sql<number>`count(*) filter (where ${attendanceMarks.checkResult} is not null)`.mapWith(Number),
    })
    .from(enrollments)
    .innerJoin(classes, eq(classes.id, enrollments.classId))
    .leftJoin(sessions, and(eq(sessions.classId, classes.id), eq(sessions.status, 'sealed')))
    .leftJoin(attendanceMarks, and(eq(attendanceMarks.sessionId, sessions.id), eq(attendanceMarks.studentId, studentId)))
    .where(eq(enrollments.studentId, studentId))
    .groupBy(classes.id, classes.code, classes.title, classes.plannedSessions)
    .orderBy(asc(classes.code));

  const live = await db
    .select({
      id: sessions.id,
      code: classes.code,
      title: classes.title,
      mode: sessions.mode,
      openedAt: sessions.openedAt,
      checkedInAt: attendanceMarks.checkedInAt,
    })
    .from(sessions)
    .innerJoin(classes, eq(classes.id, sessions.classId))
    .innerJoin(enrollments, and(eq(enrollments.classId, classes.id), eq(enrollments.studentId, studentId)))
    .leftJoin(attendanceMarks, and(eq(attendanceMarks.sessionId, sessions.id), eq(attendanceMarks.studentId, studentId)))
    .where(and(eq(sessions.status, 'open'), eq(sessions.mode, 'college')));

  const history = await db
    .select({
      sessionId: sessions.id,
      openedAt: sessions.openedAt,
      status: attendanceMarks.status,
      sampled: attendanceMarks.sampled,
      checkResult: attendanceMarks.checkResult,
      deferred: attendanceMarks.deferred,
      late: attendanceMarks.late,
      corrected: attendanceMarks.corrected,
      code: classes.code,
      title: classes.title,
      appeal: appeals.status,
    })
    .from(attendanceMarks)
    .innerJoin(sessions, eq(sessions.id, attendanceMarks.sessionId))
    .innerJoin(classes, eq(classes.id, sessions.classId))
    .leftJoin(appeals, and(eq(appeals.sessionId, sessions.id), eq(appeals.studentId, studentId)))
    .where(eq(attendanceMarks.studentId, studentId))
    .orderBy(desc(sessions.openedAt))
    .limit(30);

  return {
    classes: perClass.map((c) => ({ ...c, ...eligibility(c.planned, c.held, c.attended) })),
    live,
    history,
  };
}

// ---------------------------------------------------------------- admin

export async function adminHome(db: Executor, institutionId: string, now = Date.now()) {
  const weekAgo = new Date(now - 7 * 86400_000);
  const [week] = await db
    .select({
      sessions: sql<number>`count(*)`.mapWith(Number),
      turnout: sql<number | null>`avg(${sessions.presentCount}::float / nullif(${sessions.enrolledCount}, 0))`,
    })
    .from(sessions)
    .innerJoin(classes, eq(classes.id, sessions.classId))
    .where(and(eq(classes.institutionId, institutionId), eq(sessions.status, 'sealed'), gte(sessions.openedAt, weekAgo)));

  const [checks] = await db
    .select({
      checked: sql<number>`count(*) filter (where ${attendanceMarks.checkResult} is not null)`.mapWith(Number),
      caught: sql<number>`count(*) filter (where ${attendanceMarks.checkResult} = 'absent')`.mapWith(Number),
    })
    .from(attendanceMarks)
    .innerJoin(sessions, eq(sessions.id, attendanceMarks.sessionId))
    .innerJoin(classes, eq(classes.id, sessions.classId))
    .where(eq(classes.institutionId, institutionId));

  const perStudent = await db
    .select({
      studentId: students.id,
      name: students.name,
      rollNo: students.rollNo,
      classId: classes.id,
      code: classes.code,
      planned: classes.plannedSessions,
      held: sql<number>`count(${attendanceMarks.sessionId})`.mapWith(Number),
      attended: sql<number>`count(*) filter (where ${attendanceMarks.status} = 'present')`.mapWith(Number),
    })
    .from(attendanceMarks)
    .innerJoin(sessions, and(eq(sessions.id, attendanceMarks.sessionId), eq(sessions.status, 'sealed')))
    .innerJoin(classes, and(eq(classes.id, sessions.classId), eq(classes.mode, 'college')))
    .innerJoin(students, eq(students.id, attendanceMarks.studentId))
    .where(eq(classes.institutionId, institutionId))
    .groupBy(students.id, students.name, students.rollNo, classes.id, classes.code, classes.plannedSessions);

  const atRisk = perStudent
    .map((r) => ({ ...r, ...eligibility(r.planned, r.held, r.attended) }))
    .filter((r) => r.percent !== null && r.percent < THRESHOLD)
    .sort((a, b) => (a.percent ?? 0) - (b.percent ?? 0));

  const classRows = await db
    .select({
      id: classes.id,
      code: classes.code,
      title: classes.title,
      mode: classes.mode,
      teacher: users.name,
      held: sql<number>`(select count(*) from ${sessions} where ${sessions.classId} = ${classes.id} and ${sessions.status} = 'sealed')`.mapWith(Number),
      turnout: sql<number | null>`(select avg(${sessions.presentCount}::float / nullif(${sessions.enrolledCount}, 0)) from ${sessions} where ${sessions.classId} = ${classes.id} and ${sessions.status} = 'sealed')`,
    })
    .from(classes)
    .innerJoin(users, eq(users.id, classes.teacherId))
    .where(eq(classes.institutionId, institutionId))
    .orderBy(asc(classes.code));

  return { week, checks, atRisk, classes: classRows };
}

// ---------------------------------------------------------------- auditor

export async function auditorHome(db: Executor) {
  const openDisputes = await db
    .select({
      id: disputes.id,
      reason: disputes.reason,
      details: disputes.details,
      status: disputes.status,
      createdAt: disputes.createdAt,
      school: institutions.name,
      child: students.name,
      month: guardianSummaries.month,
      daysPresent: guardianSummaries.daysPresent,
      schoolDays: guardianSummaries.schoolDays,
    })
    .from(disputes)
    .innerJoin(institutions, eq(institutions.id, disputes.institutionId))
    .innerJoin(guardianSummaries, eq(guardianSummaries.id, disputes.summaryId))
    .innerJoin(students, eq(students.id, guardianSummaries.studentId))
    .where(inArray(disputes.status, ['open', 'investigating']))
    .orderBy(desc(disputes.createdAt));

  const [responses] = await db
    .select({
      total: sql<number>`count(*)`.mapWith(Number),
      confirmed: sql<number>`count(*) filter (where ${guardianSummaries.status} = 'confirmed')`.mapWith(Number),
      disputed: sql<number>`count(*) filter (where ${guardianSummaries.status} = 'disputed')`.mapWith(Number),
    })
    .from(guardianSummaries);

  const recentSessions = await db
    .select({
      id: sessions.id,
      openedAt: sessions.openedAt,
      mode: sessions.mode,
      present: sessions.presentCount,
      enrolled: sessions.enrolledCount,
      code: classes.code,
      school: institutions.name,
      inspection: inspections.id,
    })
    .from(sessions)
    .innerJoin(classes, eq(classes.id, sessions.classId))
    .innerJoin(institutions, eq(institutions.id, classes.institutionId))
    .leftJoin(inspections, eq(inspections.sessionId, sessions.id))
    .where(eq(sessions.status, 'sealed'))
    .orderBy(desc(sessions.openedAt))
    .limit(12);

  const scheduled = await db
    .select({ id: inspections.id, sessionId: sessions.id, openedAt: sessions.openedAt, code: classes.code, school: institutions.name })
    .from(inspections)
    .innerJoin(sessions, eq(sessions.id, inspections.sessionId))
    .innerJoin(classes, eq(classes.id, sessions.classId))
    .innerJoin(institutions, eq(institutions.id, classes.institutionId))
    .where(eq(inspections.status, 'scheduled'))
    .orderBy(desc(inspections.createdAt));

  return { openDisputes, responses, recentSessions, scheduled };
}

export async function eventCounts(db: Executor, sessionId: string) {
  const rows = await db
    .select({ type: attendanceEvents.type, n: sql<number>`count(*)`.mapWith(Number) })
    .from(attendanceEvents)
    .where(eq(attendanceEvents.sessionId, sessionId))
    .groupBy(attendanceEvents.type);
  return Object.fromEntries(rows.map((r) => [r.type, r.n])) as Record<string, number>;
}
