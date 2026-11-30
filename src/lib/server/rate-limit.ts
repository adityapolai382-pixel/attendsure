import 'server-only';
import { sql } from 'drizzle-orm';
import type { Executor } from './db';
import { rateLimits } from './db/schema';
import { fail } from './http';

/**
 * Fixed-window counter stored in Postgres, so limits hold across serverless instances
 * without a Redis dependency. One atomic upsert per check.
 */
export async function rateLimit(db: Executor, key: string, limit: number, windowSeconds: number): Promise<void> {
  const expired = sql`${rateLimits.windowStart} < now() - make_interval(secs => ${windowSeconds})`;
  const [row] = await db
    .insert(rateLimits)
    .values({ key, windowStart: new Date(), count: 1 })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`CASE WHEN ${expired} THEN 1 ELSE ${rateLimits.count} + 1 END`,
        windowStart: sql`CASE WHEN ${expired} THEN now() ELSE ${rateLimits.windowStart} END`,
      },
    })
    .returning({ count: rateLimits.count });
  if (row && row.count > limit) {
    fail(429, 'rate_limited', 'Too many attempts. Please wait a few minutes and try again.');
  }
}
