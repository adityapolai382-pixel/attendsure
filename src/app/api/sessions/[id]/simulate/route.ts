import { getDb } from '@/lib/server/db';
import { requireUser } from '@/lib/server/auth';
import { route } from '@/lib/server/http';
import { simulateCheckIns } from '@/lib/server/services/demo';

/** Demo only: simulated classmates check in through the normal verification path. */
export const POST = route<{ id: string }>(async (_req, { params }) => {
  const user = await requireUser('teacher');
  const db = await getDb();
  return simulateCheckIns(db, { sessionId: params.id, teacherId: user.id, batch: 4 });
});
