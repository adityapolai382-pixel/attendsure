import { eq } from 'drizzle-orm';
import { getDb } from '@/lib/server/db';
import { institutions } from '@/lib/server/db/schema';
import { env } from '@/lib/server/env';
import { fail, route } from '@/lib/server/http';
import { timingSafeEqual } from '@/lib/protocol';
import { runAnomalyChecks } from '@/lib/server/services/anomalies';
import { createMonthlySummaries } from '@/lib/server/services/guardian';
import { istDay } from '@/lib/server/services/sessions';

export const dynamic = 'force-dynamic';

/**
 * Scheduled job (e.g. Vercel Cron, daily 21:00 IST). Authenticated with CRON_SECRET.
 * - every night: tamper tests over recent daily counts
 * - on the last day of the month: guardian summaries + SMS for every school
 */
export const GET = route(async (req) => {
  const auth = req.headers.get('authorization') ?? '';
  if (!env.cronSecret || !timingSafeEqual(auth, `Bearer ${env.cronSecret}`)) fail(401, 'unauthorized', 'Unauthorized.');
  const db = await getDb();
  const now = Date.now();
  const anomalies = await runAnomalyChecks(db, now);

  const today = istDay(now);
  const tomorrow = istDay(now + 86400_000);
  let summaries = 0;
  if (today.slice(0, 7) !== tomorrow.slice(0, 7)) {
    const origin = env.publicOrigin ?? new URL(req.url).origin;
    for (const inst of await db.select().from(institutions).where(eq(institutions.kind, 'school'))) {
      summaries += (await createMonthlySummaries(db, { institutionId: inst.id, month: today.slice(0, 7), origin })).created;
    }
  }
  return { anomalies, summaries };
});
