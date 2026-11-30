import { getDb } from '@/lib/server/db';
import { requireStudent } from '@/lib/server/auth';
import { readJson, route, z } from '@/lib/server/http';
import { rateLimit } from '@/lib/server/rate-limit';
import { getSession, submitClaim } from '@/lib/server/services/sessions';

const b64url = (len: number) => z.string().regex(new RegExp(`^[A-Za-z0-9_-]{${len}}$`));

const Body = z.object({
  deviceId: z.string().max(40),
  slot: z.number().int().nonnegative(),
  token: b64url(11),
  nonce: z.string().regex(/^[A-Za-z0-9_-]{16,43}$/),
  deviceTime: z.iso.datetime(),
  signature: b64url(86),
  deferred: z.boolean().default(false),
});

export const POST = route<{ id: string }>(async (req, { params }) => {
  const user = await requireStudent();
  const body = await readJson(req, Body);
  const db = await getDb();
  await rateLimit(db, `claim:${user.id}`, 30, 60);
  const result = await submitClaim(db, { ...body, sessionId: params.id, studentId: user.studentId, userId: user.id });
  const row = await getSession(db, params.id);
  return { ...result, classCode: row?.cls.code, classTitle: row?.cls.title };
});
