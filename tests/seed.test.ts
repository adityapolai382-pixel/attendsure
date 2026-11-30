import { beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { verifyExport } from '@/lib/protocol';
import { connect, type DB } from '@/lib/server/db';
import { anomalies, attendanceMarks, disputes, guardianSummaries, sessions } from '@/lib/server/db/schema';
import { seed } from '@/lib/server/services/seed';
import { exportSession } from '@/lib/server/services/sessions';

let db: DB;
let seconds = 0;

beforeAll(async () => {
  db = await connect('memory://');
  const t = Date.now();
  await seed(db, Date.UTC(2026, 10, 30, 6, 0, 0));
  seconds = (Date.now() - t) / 1000;
}, 180_000);

describe('demo seed', () => {
  it('builds history through the real services', async () => {
    console.info(`seed took ${seconds.toFixed(1)} s`);
    expect(await db.$count(sessions)).toBe(18 + 16 + 30);
    expect(await db.$count(sessions, eq(sessions.status, 'open'))).toBe(0);
    // Spot-checks ran; whether a proxy was caught depends on the (unpredictable) draws.
    expect(await db.$count(attendanceMarks, eq(attendanceMarks.sampled, true))).toBeGreaterThan(30);
  });

  it('every seeded session log verifies', async () => {
    const all = await db.select({ id: sessions.id }).from(sessions);
    for (const { id } of all) {
      const report = await verifyExport(await exportSession(db, id));
      expect(report.valid, `session ${id}`).toBe(true);
    }
  });

  it('flags the heaped and the flat school, not the honest ones', async () => {
    const rows = await db.select().from(anomalies);
    const schools = new Set(rows.map((r) => r.institutionId));
    expect(schools.has('inst_cha')).toBe(true);
    expect(schools.has('inst_bar')).toBe(true);
    expect(schools.has('inst_pat')).toBe(false);
    expect(schools.has('inst_kal')).toBe(false);
  });

  it('creates guardian summaries and an auditor dispute', async () => {
    expect(await db.$count(guardianSummaries)).toBe(36);
    expect(await db.$count(disputes)).toBe(1);
  });
});
