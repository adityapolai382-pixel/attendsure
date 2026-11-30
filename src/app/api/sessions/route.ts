import { getDb } from '@/lib/server/db';
import { requireUser } from '@/lib/server/auth';
import { readJson, route, z } from '@/lib/server/http';
import { openSession } from '@/lib/server/services/sessions';

const Body = z.object({ classId: z.string().max(40) });

export const POST = route(async (req) => {
  const user = await requireUser('teacher');
  const { classId } = await readJson(req, Body);
  const db = await getDb();
  const s = await openSession(db, { teacherId: user.id, classId });
  return { id: s.id, mode: s.mode };
});
