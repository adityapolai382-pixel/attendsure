import { getDb } from '@/lib/server/db';
import { requireUser } from '@/lib/server/auth';
import { sessionFor } from '@/lib/server/access';
import { fail, route } from '@/lib/server/http';
import { sessionKeyFor } from '@/lib/server/services/sessions';
import { sessionKeyToString } from '@/lib/protocol';

export const dynamic = 'force-dynamic';

/**
 * Hands the teacher's screen the key for *this* session only, so it can keep rotating the code
 * if the connection drops. The teacher's root key never leaves the server.
 */
export const GET = route<{ id: string }>(async (_req, { params }) => {
  const user = await requireUser('teacher');
  const db = await getDb();
  const { session } = await sessionFor(db, user, params.id, 'owner');
  if (session.status !== 'open' || session.mode !== 'college') fail(409, 'not_open', 'This session is not taking check-ins.');
  return {
    sessionKey: sessionKeyToString(await sessionKeyFor(db, session)),
    slotSeconds: session.slotSeconds,
    serverTime: Date.now(),
  };
});
