/**
 * Database schema (PostgreSQL; PGlite in development and tests).
 *
 * Two kinds of table:
 * - `attendance_events` is the source of truth. It is append-only, enforced by a trigger
 *   (see drizzle/0001_append_only.sql), and every row is a link in its session's hash chain.
 * - `attendance_marks` is a read model derived from those events, so dashboards don't have to
 *   replay chains on every request. It can always be rebuilt from the events.
 *
 * Personal data (names, guardian phones) lives only in `students`/`users`, never inside a
 * hashed event, so an erasure request doesn't break tamper evidence.
 */

import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });
const createdAt = () => ts('created_at').notNull().defaultNow();

export type Role = 'teacher' | 'student' | 'admin' | 'auditor';
export type ClassMode = 'college' | 'school';
export type MarkStatus = 'present' | 'absent' | 'flagged';

export const institutions = pgTable('institutions', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  kind: text('kind').$type<ClassMode>().notNull(),
  district: text('district').notNull(),
  block: text('block'),
  createdAt: createdAt(),
});

export const users = pgTable(
  'users',
  {
    id: text('id').primaryKey(),
    institutionId: text('institution_id').references(() => institutions.id),
    email: text('email').notNull(),
    name: text('name').notNull(),
    role: text('role').$type<Role>().notNull(),
    createdAt: createdAt(),
    disabledAt: ts('disabled_at'),
  },
  (t) => [uniqueIndex('users_email_uq').on(t.email)],
);

export const students = pgTable(
  'students',
  {
    id: text('id').primaryKey(),
    institutionId: text('institution_id')
      .notNull()
      .references(() => institutions.id),
    userId: text('user_id').references(() => users.id),
    name: text('name').notNull(),
    rollNo: text('roll_no').notNull(),
    guardianName: text('guardian_name'),
    /** AES-256-GCM ciphertext, bound to this row's id. Never stored in the clear. */
    guardianPhoneEnc: text('guardian_phone_enc'),
    guardianPhoneLast4: text('guardian_phone_last4'),
    erasedAt: ts('erased_at'),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex('students_roll_uq').on(t.institutionId, t.rollNo),
    uniqueIndex('students_user_uq').on(t.userId),
  ],
);

export const classes = pgTable(
  'classes',
  {
    id: text('id').primaryKey(),
    institutionId: text('institution_id')
      .notNull()
      .references(() => institutions.id),
    teacherId: text('teacher_id')
      .notNull()
      .references(() => users.id),
    code: text('code').notNull(),
    title: text('title').notNull(),
    mode: text('mode').$type<ClassMode>().notNull(),
    term: text('term').notNull(),
    /** Sessions planned for the term; used for the "classes you can still miss" maths. */
    plannedSessions: integer('planned_sessions').notNull().default(40),
    createdAt: createdAt(),
  },
  (t) => [index('classes_teacher_idx').on(t.teacherId)],
);

export const enrollments = pgTable(
  'enrollments',
  {
    classId: text('class_id')
      .notNull()
      .references(() => classes.id),
    studentId: text('student_id')
      .notNull()
      .references(() => students.id),
  },
  (t) => [primaryKey({ columns: [t.classId, t.studentId] }), index('enrollments_student_idx').on(t.studentId)],
);

/** Per-teacher HMAC root key, encrypted at rest. Session keys are derived from it. */
export const teacherKeys = pgTable('teacher_keys', {
  teacherId: text('teacher_id')
    .primaryKey()
    .references(() => users.id),
  keyEnc: text('key_enc').notNull(),
  createdAt: createdAt(),
});

export const devices = pgTable(
  'devices',
  {
    id: text('id').primaryKey(),
    studentId: text('student_id')
      .notNull()
      .references(() => students.id),
    publicKeyJwk: jsonb('public_key_jwk').$type<JsonWebKey>().notNull(),
    label: text('label').notNull(),
    status: text('status').$type<'active' | 'revoked'>().notNull(),
    createdAt: createdAt(),
    revokedAt: ts('revoked_at'),
  },
  (t) => [
    // One active device per student, enforced by the database rather than application code.
    uniqueIndex('devices_one_active_uq').on(t.studentId).where(sql`status = 'active'`),
  ],
);

export const deviceRequests = pgTable(
  'device_requests',
  {
    id: text('id').primaryKey(),
    /** Chosen by the phone when it creates its key, so it can sign before approval comes back. */
    deviceId: text('device_id').notNull(),
    studentId: text('student_id')
      .notNull()
      .references(() => students.id),
    publicKeyJwk: jsonb('public_key_jwk').$type<JsonWebKey>().notNull(),
    label: text('label').notNull(),
    reason: text('reason').notNull(),
    status: text('status').$type<'pending' | 'approved' | 'denied'>().notNull().default('pending'),
    decidedBy: text('decided_by').references(() => users.id),
    decidedAt: ts('decided_at'),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('device_requests_one_pending_uq').on(t.studentId).where(sql`status = 'pending'`)],
);

export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    classId: text('class_id')
      .notNull()
      .references(() => classes.id),
    teacherId: text('teacher_id')
      .notNull()
      .references(() => users.id),
    mode: text('mode').$type<ClassMode>().notNull(),
    status: text('status').$type<'open' | 'sealed'>().notNull(),
    slotSeconds: integer('slot_seconds').notNull(),
    openedAt: ts('opened_at').notNull(),
    closedAt: ts('closed_at'),
    openedSlot: bigint('opened_slot', { mode: 'number' }).notNull(),
    closedSlot: bigint('closed_slot', { mode: 'number' }),
    /** Revealed in the seal event. Never sent to the teacher while the session is open. */
    saltHex: text('salt_hex').notNull(),
    sampleCommit: text('sample_commit').notNull(),
    headSeq: integer('head_seq').notNull().default(0),
    headHash: text('head_hash').notNull(),
    sealedRoot: text('sealed_root'),
    presentCount: integer('present_count').notNull().default(0),
    enrolledCount: integer('enrolled_count').notNull(),
    /** Offline check-ins are accepted until this time, if their slot is inside the session. */
    syncDeadline: ts('sync_deadline'),
  },
  (t) => [
    index('sessions_class_idx').on(t.classId, t.openedAt),
    index('sessions_teacher_idx').on(t.teacherId),
    uniqueIndex('sessions_one_open_per_class_uq').on(t.classId).where(sql`status = 'open'`),
  ],
);

export const attendanceEvents = pgTable(
  'attendance_events',
  {
    sessionId: text('session_id')
      .notNull()
      .references(() => sessions.id),
    seq: integer('seq').notNull(),
    type: text('type').notNull(),
    subjectId: text('subject_id'),
    deviceId: text('device_id'),
    actorId: text('actor_id'),
    at: text('at').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    prevHash: text('prev_hash').notNull(),
    hash: text('hash').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.sessionId, t.seq] }),
    // One claim per student and one per device per session: a backstop below the service checks.
    uniqueIndex('events_claim_student_uq').on(t.sessionId, t.subjectId).where(sql`type = 'claim'`),
    uniqueIndex('events_claim_device_uq').on(t.sessionId, t.deviceId).where(sql`type = 'claim'`),
    uniqueIndex('events_spot_check_uq').on(t.sessionId, t.subjectId).where(sql`type = 'spot_check'`),
    index('events_subject_idx').on(t.subjectId),
  ],
);

export const attendanceMarks = pgTable(
  'attendance_marks',
  {
    sessionId: text('session_id')
      .notNull()
      .references(() => sessions.id),
    studentId: text('student_id')
      .notNull()
      .references(() => students.id),
    status: text('status').$type<MarkStatus>().notNull(),
    confidence: integer('confidence').notNull(),
    deferred: boolean('deferred').notNull().default(false),
    late: boolean('late').notNull().default(false),
    sampled: boolean('sampled').notNull().default(false),
    checkResult: text('check_result').$type<'present' | 'absent' | null>(),
    corrected: boolean('corrected').notNull().default(false),
    checkedInAt: ts('checked_in_at'),
    sourceSeq: integer('source_seq').notNull(),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.studentId] }), index('marks_student_idx').on(t.studentId)],
);

export const appeals = pgTable(
  'appeals',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id')
      .notNull()
      .references(() => sessions.id),
    studentId: text('student_id')
      .notNull()
      .references(() => students.id),
    reason: text('reason').notNull(),
    status: text('status').$type<'pending' | 'accepted' | 'rejected'>().notNull().default('pending'),
    decidedBy: text('decided_by').references(() => users.id),
    decidedAt: ts('decided_at'),
    decisionNote: text('decision_note'),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('appeals_one_per_record_uq').on(t.sessionId, t.studentId)],
);

/** Daily counts per class, from our own registers or imported from other schools' reports. */
export const dailyCounts = pgTable(
  'daily_counts',
  {
    id: text('id').primaryKey(),
    institutionId: text('institution_id')
      .notNull()
      .references(() => institutions.id),
    classLabel: text('class_label').notNull(),
    day: text('day').notNull(), // YYYY-MM-DD
    enrolled: integer('enrolled').notNull(),
    reported: integer('reported').notNull(),
    headcount: integer('headcount'),
    source: text('source').$type<'register' | 'imported'>().notNull(),
  },
  (t) => [uniqueIndex('daily_counts_uq').on(t.institutionId, t.classLabel, t.day)],
);

export const anomalies = pgTable(
  'anomalies',
  {
    id: text('id').primaryKey(),
    institutionId: text('institution_id')
      .notNull()
      .references(() => institutions.id),
    classLabel: text('class_label').notNull(),
    test: text('test').notNull(),
    severity: text('severity').$type<'low' | 'medium' | 'high'>().notNull(),
    statistic: real('statistic').notNull(),
    pValue: real('p_value'),
    summary: text('summary').notNull(),
    windowStart: text('window_start').notNull(),
    windowEnd: text('window_end').notNull(),
    status: text('status').$type<'open' | 'reviewing' | 'closed'>().notNull().default('open'),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('anomalies_window_uq').on(t.institutionId, t.classLabel, t.test, t.windowEnd)],
);

export const guardianSummaries = pgTable(
  'guardian_summaries',
  {
    id: text('id').primaryKey(),
    studentId: text('student_id')
      .notNull()
      .references(() => students.id),
    month: text('month').notNull(), // YYYY-MM
    daysPresent: integer('days_present').notNull(),
    schoolDays: integer('school_days').notNull(),
    mealsServed: integer('meals_served').notNull(),
    /** SHA-256 of the link token sent by SMS; the token itself is never stored. */
    tokenHash: text('token_hash').notNull(),
    expiresAt: ts('expires_at').notNull(),
    status: text('status').$type<'pending' | 'confirmed' | 'disputed'>().notNull().default('pending'),
    respondedAt: ts('responded_at'),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex('guardian_summaries_token_uq').on(t.tokenHash),
    uniqueIndex('guardian_summaries_month_uq').on(t.studentId, t.month),
  ],
);

/** Guardian disputes. Visible to auditors only: the school can't see, edit or suppress them. */
export const disputes = pgTable('disputes', {
  id: text('id').primaryKey(),
  summaryId: text('summary_id')
    .notNull()
    .references(() => guardianSummaries.id),
  institutionId: text('institution_id')
    .notNull()
    .references(() => institutions.id),
  reason: text('reason').$type<'absent_marked_present' | 'meals_not_received' | 'other'>().notNull(),
  details: text('details'),
  status: text('status').$type<'open' | 'investigating' | 'resolved'>().notNull().default('open'),
  resolvedBy: text('resolved_by').references(() => users.id),
  resolution: text('resolution'),
  createdAt: createdAt(),
});

export const inspections = pgTable('inspections', {
  id: text('id').primaryKey(),
  sessionId: text('session_id')
    .notNull()
    .references(() => sessions.id),
  drawnBy: text('drawn_by')
    .notNull()
    .references(() => users.id),
  status: text('status').$type<'scheduled' | 'done'>().notNull().default('scheduled'),
  createdAt: createdAt(),
});

// ---------- auth & platform ----------

export const authSessions = pgTable(
  'auth_sessions',
  {
    /** SHA-256 of the cookie value; a database leak doesn't hand out live sessions. */
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    createdAt: createdAt(),
    expiresAt: ts('expires_at').notNull(),
    lastSeenAt: ts('last_seen_at').notNull().defaultNow(),
    userAgent: text('user_agent'),
  },
  (t) => [index('auth_sessions_user_idx').on(t.userId)],
);

export const otpCodes = pgTable(
  'otp_codes',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull(),
    /** HMAC-SHA256(pepper, email|code). */
    codeHash: text('code_hash').notNull(),
    attempts: integer('attempts').notNull().default(0),
    expiresAt: ts('expires_at').notNull(),
    consumedAt: ts('consumed_at'),
    createdAt: createdAt(),
  },
  (t) => [index('otp_email_idx').on(t.email, t.createdAt)],
);

export const rateLimits = pgTable('rate_limits', {
  key: text('key').primaryKey(),
  windowStart: ts('window_start').notNull(),
  count: integer('count').notNull(),
});

/** Server signing keys for session seals. Private half encrypted at rest. */
export const serverKeys = pgTable('server_keys', {
  id: text('id').primaryKey(),
  publicJwk: jsonb('public_jwk').$type<JsonWebKey>().notNull(),
  privateJwkEnc: text('private_jwk_enc').notNull(),
  active: boolean('active').notNull().default(true),
  createdAt: createdAt(),
});

/** Messages a real SMS/email provider would send. Development builds read them from here. */
export const outbox = pgTable('outbox', {
  id: text('id').primaryKey(),
  channel: text('channel').$type<'sms' | 'email'>().notNull(),
  toMasked: text('to_masked').notNull(),
  body: text('body').notNull(),
  createdAt: createdAt(),
});
