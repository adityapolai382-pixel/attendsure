import { getDb } from '@/lib/server/db';
import { requireStudent } from '@/lib/server/auth';
import { readJson, route, z } from '@/lib/server/http';
import { requestDeviceChange } from '@/lib/server/services/devices';
import { rateLimit } from '@/lib/server/rate-limit';

const Body = z.object({
  deviceId: z.string().max(40),
  publicJwk: z.record(z.string(), z.unknown()),
  label: z.string().min(1).max(60),
  reason: z.string().trim().min(5, 'Say briefly why you are changing phones').max(300),
});

export const POST = route(async (req) => {
  const user = await requireStudent();
  const body = await readJson(req, Body);
  const db = await getDb();
  await rateLimit(db, `device-change:${user.id}`, 5, 86400);
  return requestDeviceChange(db, { studentId: user.studentId, ...body });
});
