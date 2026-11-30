import { getDb } from '@/lib/server/db';
import { requireStudent } from '@/lib/server/auth';
import { readJson, route, z } from '@/lib/server/http';
import { rateLimit } from '@/lib/server/rate-limit';
import { createAppeal } from '@/lib/server/services/appeals';

const Body = z.object({ sessionId: z.string().max(40), reason: z.string().max(500) });

export const POST = route(async (req) => {
  const user = await requireStudent();
  const body = await readJson(req, Body);
  const db = await getDb();
  await rateLimit(db, `appeal:${user.id}`, 10, 86400);
  return createAppeal(db, { studentId: user.studentId, ...body });
});
