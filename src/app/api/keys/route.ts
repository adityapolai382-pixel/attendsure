import { getDb } from '@/lib/server/db';
import { serverKeys } from '@/lib/server/db/schema';
import { route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

/** Public seal-signing keys, so auditors can verify exported logs independently. */
export const GET = route(async () => {
  const db = await getDb();
  const keys = await db.select({ id: serverKeys.id, publicJwk: serverKeys.publicJwk, active: serverKeys.active }).from(serverKeys);
  return { keys };
});
