import { getDb } from '@/lib/server/db';
import { requireUser } from '@/lib/server/auth';
import { readJson, route, z } from '@/lib/server/http';
import { submitRegister } from '@/lib/server/services/sessions';

const Body = z.object({
  headcount: z.number().int().min(0).max(500),
  absentIds: z.array(z.string().max(40)).max(500),
  meals: z.number().int().min(0).max(500),
  note: z.string().max(300).optional(),
});

export const POST = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser('teacher');
  const body = await readJson(req, Body);
  const db = await getDb();
  return submitRegister(db, { teacherId: user.id, sessionId: params.id, ...body });
});
