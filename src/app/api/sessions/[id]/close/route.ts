import { getDb } from '@/lib/server/db';
import { requireUser } from '@/lib/server/auth';
import { route } from '@/lib/server/http';
import { closeSession } from '@/lib/server/services/sessions';

export const POST = route<{ id: string }>(async (_req, { params }) => {
  const user = await requireUser('teacher');
  const db = await getDb();
  return closeSession(db, { teacherId: user.id, sessionId: params.id });
});
