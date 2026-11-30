import { getDb } from '@/lib/server/db';
import { clientIp, readJson, route, z } from '@/lib/server/http';
import { respondToSummary } from '@/lib/server/services/guardian';

const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('confirm') }),
  z.object({
    action: z.literal('dispute'),
    reason: z.enum(['absent_marked_present', 'meals_not_received', 'other']),
    details: z.string().max(500).optional(),
  }),
]);

/** Public: the link token in the URL is the credential. Rate limited per IP. */
export const POST = route<{ token: string }>(async (req, { params }) => {
  const body = await readJson(req, Body);
  const db = await getDb();
  return respondToSummary(db, { token: params.token, ip: clientIp(req), ...body });
});
