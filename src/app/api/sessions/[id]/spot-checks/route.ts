import { getDb } from '@/lib/server/db';
import { requireUser } from '@/lib/server/auth';
import { readJson, route, z } from '@/lib/server/http';
import { recordSpotCheck } from '@/lib/server/services/sessions';

const Body = z.object({ studentId: z.string().max(40), result: z.enum(['present', 'absent']) });

export const POST = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser('teacher');
  const body = await readJson(req, Body);
  const db = await getDb();
  return recordSpotCheck(db, { teacherId: user.id, sessionId: params.id, ...body });
});
