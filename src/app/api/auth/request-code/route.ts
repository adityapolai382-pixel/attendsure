import { getDb } from '@/lib/server/db';
import { clientIp, readJson, route, z } from '@/lib/server/http';
import { requestCode } from '@/lib/server/services/auth';

const Body = z.object({ email: z.email().max(200) });

export const POST = route(async (req) => {
  const { email } = await readJson(req, Body);
  const db = await getDb();
  const { devCode } = await requestCode(db, email, clientIp(req));
  return { ok: true, devCode };
});
