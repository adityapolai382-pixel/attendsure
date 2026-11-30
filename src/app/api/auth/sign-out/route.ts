import { getDb } from '@/lib/server/db';
import { clearSessionCookie, sessionToken } from '@/lib/server/auth';
import { route } from '@/lib/server/http';
import { destroyAuthSession } from '@/lib/server/services/auth';

export const POST = route(async () => {
  const db = await getDb();
  await destroyAuthSession(db, sessionToken());
  clearSessionCookie();
  return { ok: true };
});
