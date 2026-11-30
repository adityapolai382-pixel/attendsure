import { eq } from 'drizzle-orm';
import { getDb } from '@/lib/server/db';
import { disputes } from '@/lib/server/db/schema';
import { requireUser } from '@/lib/server/auth';
import { fail, readJson, route, z } from '@/lib/server/http';

const Body = z.object({
  status: z.enum(['investigating', 'resolved']),
  resolution: z.string().trim().max(500).optional(),
});

export const POST = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser('auditor');
  const body = await readJson(req, Body);
  if (body.status === 'resolved' && !body.resolution) fail(400, 'resolution_required', 'Describe what you found.');
  const db = await getDb();
  const updated = await db
    .update(disputes)
    .set({ status: body.status, resolution: body.resolution ?? null, resolvedBy: body.status === 'resolved' ? user.id : null })
    .where(eq(disputes.id, params.id))
    .returning({ id: disputes.id });
  if (!updated.length) fail(404, 'dispute_not_found', 'Dispute not found.');
  return { ok: true };
});
