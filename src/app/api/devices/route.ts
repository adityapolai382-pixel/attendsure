import { getDb } from '@/lib/server/db';
import { requireStudent } from '@/lib/server/auth';
import { readJson, route, z } from '@/lib/server/http';
import { deviceStatus, enrollDevice } from '@/lib/server/services/devices';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  const user = await requireStudent();
  const db = await getDb();
  return { studentId: user.studentId, userId: user.id, ...(await deviceStatus(db, user.studentId)) };
});

const Body = z.object({
  deviceId: z.string().max(40),
  publicJwk: z.record(z.string(), z.unknown()),
  label: z.string().min(1).max(60),
});

export const POST = route(async (req) => {
  const user = await requireStudent();
  const body = await readJson(req, Body);
  const db = await getDb();
  return enrollDevice(db, { studentId: user.studentId, ...body });
});
