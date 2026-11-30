import { getDb } from '@/lib/server/db';
import { requireUser } from '@/lib/server/auth';
import { route } from '@/lib/server/http';
import { drawInspections } from '@/lib/server/services/anomalies';

export const POST = route(async () => {
  const user = await requireUser('auditor');
  const db = await getDb();
  return drawInspections(db, { auditorId: user.id, count: 3 });
});
