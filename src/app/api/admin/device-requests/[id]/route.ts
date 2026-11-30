import { getDb } from '@/lib/server/db';
import { requireUser } from '@/lib/server/auth';
import { fail, readJson, route, z } from '@/lib/server/http';
import { decideDeviceRequest } from '@/lib/server/services/devices';

const Body = z.object({ approve: z.boolean() });

export const POST = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser('admin');
  if (!user.institutionId) fail(403, 'forbidden', 'No institution on this account.');
  const { approve } = await readJson(req, Body);
  const db = await getDb();
  await decideDeviceRequest(db, { adminId: user.id, institutionId: user.institutionId, requestId: params.id, approve });
  return { ok: true };
});
