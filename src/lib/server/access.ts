import 'server-only';
import type { Executor } from './db';
import { fail } from './http';
import type { CurrentUser } from './services/auth';
import { getSession } from './services/sessions';

/**
 * Who may see a session:
 * - the teacher who ran it (and only they may act on it),
 * - an admin of the same institution (read-only, plus appeals),
 * - a district auditor (read-only).
 */
export async function sessionFor(db: Executor, user: CurrentUser, sessionId: string, need: 'owner' | 'read') {
  const row = await getSession(db, sessionId);
  if (!row) fail(404, 'session_not_found', 'Session not found.');
  const owner = user.role === 'teacher' && row.session.teacherId === user.id;
  const reader = owner || (user.role === 'admin' && user.institutionId === row.cls.institutionId) || user.role === 'auditor';
  if (need === 'owner' ? !owner : !reader) fail(404, 'session_not_found', 'Session not found.');
  return row;
}
