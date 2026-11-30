import { readJson, route, z } from '@/lib/server/http';
import { verifyExport, type SessionExport } from '@/lib/protocol';

/** Public: anyone holding an exported log can check it. Same code as the in-browser verifier. */
export const POST = route(async (req) => {
  const body = await readJson(req, z.object({ format: z.literal('upasthiti-session-log/v1') }).loose());
  return verifyExport(body as unknown as SessionExport);
});
