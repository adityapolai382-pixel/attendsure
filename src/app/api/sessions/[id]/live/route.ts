import { getDb } from '@/lib/server/db';
import { requireUser } from '@/lib/server/auth';
import { sessionFor } from '@/lib/server/access';
import { route } from '@/lib/server/http';
import { liveView } from '@/lib/server/services/sessions';

export const dynamic = 'force-dynamic';

export const GET = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser('teacher');
  const db = await getDb();
  await sessionFor(db, user, params.id, 'owner');
  const since = Math.max(0, Number(new URL(req.url).searchParams.get('since')) || 0);
  return liveView(db, params.id, since);
});
