import { sql } from 'drizzle-orm';
import { getDb } from '@/lib/server/db';
import { route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  const db = await getDb();
  await db.execute(sql`select 1`);
  return { ok: true };
});
