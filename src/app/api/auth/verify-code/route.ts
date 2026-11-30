import { getDb } from '@/lib/server/db';
import { setSessionCookie } from '@/lib/server/auth';
import { readJson, route, z } from '@/lib/server/http';
import { verifyCode } from '@/lib/server/services/auth';

const Body = z.object({ email: z.email().max(200), code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code') });

export const POST = route(async (req) => {
  const { email, code } = await readJson(req, Body);
  const db = await getDb();
  const { user, token } = await verifyCode(db, email, code, req.headers.get('user-agent'));
  setSessionCookie(token);
  return { ok: true, role: user.role };
});
