import { getDb } from '@/lib/server/db';
import { requireUser } from '@/lib/server/auth';
import { fail, readJson, route, z } from '@/lib/server/http';
import { decideAppeal } from '@/lib/server/services/appeals';

const Body = z.object({ accept: z.boolean(), note: z.string().max(300).default('') });

export const POST = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser('admin');
  if (!user.institutionId) fail(403, 'forbidden', 'No institution on this account.');
  const body = await readJson(req, Body);
  const db = await getDb();
  await decideAppeal(db, { adminId: user.id, institutionId: user.institutionId, appealId: params.id, ...body });
  return { ok: true };
});
