import 'server-only';
import { and, eq, inArray } from 'drizzle-orm';
import type { Executor } from '../db';
import { attendanceEvents } from '../db/schema';
import { sessionRoster } from './queries';
import { getSession } from './sessions';

/** Everything the sealed-session page needs, in one place for teacher, admin and auditor views. */
export async function sealedSessionView(db: Executor, sessionId: string) {
  const row = await getSession(db, sessionId);
  if (!row) return null;
  const roster = await sessionRoster(db, sessionId, row.cls.id);
  const events = await db
    .select({ type: attendanceEvents.type, payload: attendanceEvents.payload })
    .from(attendanceEvents)
    .where(and(eq(attendanceEvents.sessionId, sessionId), inArray(attendanceEvents.type, ['seal', 'register'])));
  const sealEv = events.find((e) => e.type === 'seal')?.payload;
  const regEv = events.find((e) => e.type === 'register')?.payload;
  return {
    ...row,
    roster,
    seal: sealEv
      ? {
          keyId: String(sealEv.keyId),
          signature: String(sealEv.signature),
          sample: sealEv.sample as string[],
          deferred: sealEv.deferred as string[],
        }
      : null,
    register: regEv
      ? {
          headcount: Number(regEv.headcount),
          meals: Number(regEv.meals),
          reconciled: Boolean(regEv.reconciled),
          note: (regEv.note as string | null) ?? null,
        }
      : null,
  };
}
