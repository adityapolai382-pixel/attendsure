import 'server-only';
import { and, asc, desc, eq, gte, notInArray } from 'drizzle-orm';
import { randomBytes, randomId } from '@/lib/protocol';
import { runAllTests } from '@/lib/stats';
import type { DB } from '../db';
import { anomalies, classes, dailyCounts, inspections, institutions, sessions } from '../db/schema';
import { istDay } from './sessions';

export const WINDOW_DAYS = 45;

/** Nightly job: run the tamper tests over every class's recent daily counts. */
export async function runAnomalyChecks(db: DB, now = Date.now()) {
  const since = istDay(now - WINDOW_DAYS * 86400_000);
  const rows = await db
    .select()
    .from(dailyCounts)
    .where(gte(dailyCounts.day, since))
    .orderBy(asc(dailyCounts.institutionId), asc(dailyCounts.classLabel), asc(dailyCounts.day));

  const groups = new Map<string, typeof rows>();
  for (const r of rows) {
    const k = `${r.institutionId}|${r.classLabel}`;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }

  let flagged = 0;
  for (const series of groups.values()) {
    if (series.length < 15) continue;
    const counts = series.map((r) => r.reported);
    const enrolled = Math.max(...series.map((r) => r.enrolled));
    const heads = series.every((r) => r.headcount != null) ? series.map((r) => r.headcount!) : undefined;
    for (const t of runAllTests(counts, enrolled, heads)) {
      if (!t.flagged) continue;
      flagged++;
      await db
        .insert(anomalies)
        .values({
          id: `anm_${randomId(10)}`,
          institutionId: series[0].institutionId,
          classLabel: series[0].classLabel,
          test: t.test,
          severity: t.severity,
          statistic: t.statistic,
          pValue: t.pValue,
          summary: t.summary,
          windowStart: series[0].day,
          windowEnd: series[series.length - 1].day,
        })
        .onConflictDoNothing();
    }
  }
  return { classesChecked: groups.size, flagged };
}

export async function openAnomalies(db: DB) {
  return db
    .select({ a: anomalies, school: institutions.name })
    .from(anomalies)
    .innerJoin(institutions, eq(institutions.id, anomalies.institutionId))
    .where(eq(anomalies.status, 'open'))
    .orderBy(desc(anomalies.createdAt));
}

/**
 * Surprise inspections: sessions are drawn *after* they happen, uniformly at random, so a
 * school can't prepare for the day an inspector checks. Spot-check maths applied to institutions.
 */
export async function drawInspections(db: DB, opts: { auditorId: string; count?: number; now?: number }) {
  const now = opts.now ?? Date.now();
  const already = (await db.select({ id: inspections.sessionId }).from(inspections)).map((r) => r.id);
  const pool = await db
    .select({ id: sessions.id })
    .from(sessions)
    .innerJoin(classes, eq(classes.id, sessions.classId))
    .where(
      and(
        eq(sessions.status, 'sealed'),
        gte(sessions.openedAt, new Date(now - 14 * 86400_000)),
        already.length ? notInArray(sessions.id, already) : undefined,
      ),
    );
  const picked: string[] = [];
  const ids = pool.map((p) => p.id);
  const want = Math.min(opts.count ?? 3, ids.length);
  while (picked.length < want) {
    const r = new DataView(randomBytes(4).buffer).getUint32(0) % ids.length;
    picked.push(ids.splice(r, 1)[0]);
  }
  if (picked.length) {
    await db
      .insert(inspections)
      .values(picked.map((sessionId) => ({ id: `insp_${randomId(10)}`, sessionId, drawnBy: opts.auditorId })));
  }
  return { picked };
}
