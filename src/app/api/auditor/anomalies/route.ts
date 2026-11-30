import { getDb } from '@/lib/server/db';
import { requireUser } from '@/lib/server/auth';
import { route } from '@/lib/server/http';
import { runAnomalyChecks } from '@/lib/server/services/anomalies';

export const POST = route(async () => {
  await requireUser('auditor');
  const db = await getDb();
  return runAnomalyChecks(db);
});
