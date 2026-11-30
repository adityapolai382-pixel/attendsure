/**
 * Append-only, hash-chained session log.
 *
 *   h_0 = 0^64
 *   h_i = SHA-256( h_{i-1} || "\n" || canonicalJson(body_i) )
 *
 * Every event in a session (open, each claim, the seal, spot-check results, corrections) is a
 * link in one chain. Nothing is ever updated in place: a correction is a new event that names
 * who made it and why. Bodies hold opaque ids only, never names or phone numbers, so personal
 * data can be erased later without breaking the chain.
 */

import { canonicalJson, sha256Hex } from './encoding';

export const GENESIS_HASH = '0'.repeat(64);

export type EventType = 'open' | 'claim' | 'register' | 'seal' | 'spot_check' | 'correction';

export interface EventBody {
  seq: number; // 1-based position in the session's chain
  type: EventType;
  sessionId: string;
  subjectId: string | null; // student the event is about (if any)
  deviceId: string | null;
  actorId: string | null; // user who caused it (teacher, admin, or the student themself)
  at: string; // ISO-8601 server time, stored as text so it hashes identically forever
  payload: Record<string, unknown>;
}

export interface ChainEvent extends EventBody {
  prevHash: string;
  hash: string;
}

export function eventBody(e: EventBody): EventBody {
  return {
    seq: e.seq,
    type: e.type,
    sessionId: e.sessionId,
    subjectId: e.subjectId,
    deviceId: e.deviceId,
    actorId: e.actorId,
    at: e.at,
    payload: e.payload,
  };
}

export function hashEvent(prevHash: string, body: EventBody): Promise<string> {
  return sha256Hex(`${prevHash}\n${canonicalJson(eventBody(body))}`);
}

export type ChainCheck =
  | { ok: true; head: string; length: number }
  | { ok: false; index: number; seq: number; reason: 'sequence' | 'link' | 'content'; expected: string; found: string };

/**
 * Recompute every hash from the event contents. The previous version of this project only
 * compared each block's prevHash with the block before it, so editing a record's status
 * (without touching its stored hash) went unnoticed. Recomputing from content closes that gap.
 */
export async function verifyChain(events: ChainEvent[]): Promise<ChainCheck> {
  let prev = GENESIS_HASH;
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    if (e.seq !== i + 1) {
      return { ok: false, index: i, seq: e.seq, reason: 'sequence', expected: String(i + 1), found: String(e.seq) };
    }
    if (e.prevHash !== prev) {
      return { ok: false, index: i, seq: e.seq, reason: 'link', expected: prev, found: e.prevHash };
    }
    const recomputed = await hashEvent(prev, e);
    if (recomputed !== e.hash) {
      return { ok: false, index: i, seq: e.seq, reason: 'content', expected: recomputed, found: e.hash };
    }
    prev = e.hash;
  }
  return { ok: true, head: prev, length: events.length };
}
