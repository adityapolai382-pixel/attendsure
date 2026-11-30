/**
 * Sealing a session and verifying an exported session log.
 * The verifier is pure and runs the same in the browser (/verify) and on the server (/api/verify).
 */

import { verifyChain, type ChainEvent, type ChainCheck } from './chain';
import { verifyMessage } from './claims';
import { commitToSalt, drawSample, sampleSize } from './sampling';

export interface SealPayload {
  root: string; // hash of the last event before the seal
  count: number; // number of events before the seal
  saltHex: string; // revealed; must match the commitment in the open event
  sample: string[]; // random spot-check draw (sorted student ids)
  deferred: string[]; // claims synced from an offline queue: always checked
  presentCount: number;
  enrolled: number;
  closedSlot: number;
  keyId: string;
  signature: string; // server ECDSA P-256 over sealMessage()
}

export function sealMessage(sessionId: string, p: Omit<SealPayload, 'keyId' | 'signature'>): string {
  return [
    'upasthiti/seal/v1',
    sessionId,
    p.count,
    p.root,
    p.saltHex,
    p.sample.join(','),
    p.deferred.join(','),
    p.presentCount,
    p.enrolled,
    p.closedSlot,
  ].join('|');
}

export interface SessionExport {
  format: 'upasthiti-session-log/v1';
  exportedAt: string;
  session: {
    id: string;
    classCode: string;
    classTitle: string;
    institution: string;
    mode: 'college' | 'school';
    slotSeconds: number;
    status: 'open' | 'sealed';
  };
  events: ChainEvent[];
  serverKey: { keyId: string; publicJwk: JsonWebKey } | null;
  /** Names for humans. Deliberately outside the hash chain so personal data can be erased. */
  roster: Record<string, { name: string; rollNo: string }>;
}

export interface VerifyReport {
  chain: ChainCheck;
  events: number;
  sealed: boolean;
  checks: { id: string; label: string; ok: boolean | null; detail: string }[];
  valid: boolean;
}

/** Claims that count towards the sample: only those before the seal. */
function claimsBefore(events: ChainEvent[], seq: number) {
  const onTime: string[] = [];
  const deferred: string[] = [];
  for (const e of events) {
    if (e.seq >= seq) break;
    if (e.type !== 'claim' || !e.subjectId) continue;
    (e.payload.deferred ? deferred : onTime).push(e.subjectId);
  }
  return { onTime, deferred: deferred.sort() };
}

export async function verifyExport(exp: SessionExport): Promise<VerifyReport> {
  const checks: VerifyReport['checks'] = [];
  const events = Array.isArray(exp?.events) ? exp.events : [];
  const chain = await verifyChain(events);
  checks.push({
    id: 'chain',
    label: 'Every record matches its hash',
    ok: chain.ok,
    detail: chain.ok
      ? `${chain.length} records recomputed from their contents`
      : `Record #${chain.seq} fails (${chain.reason === 'content' ? 'its contents were changed' : chain.reason === 'link' ? 'it does not link to the record before it' : 'records are out of order'})`,
  });

  const open = events[0];
  const seal = events.find((e) => e.type === 'seal');
  if (!open || open.type !== 'open') {
    checks.push({ id: 'open', label: 'Log starts with the session opening', ok: false, detail: 'First record is not an open event' });
    return { chain, events: events.length, sealed: false, checks, valid: false };
  }
  if (!seal) {
    checks.push({ id: 'seal', label: 'Session is sealed', ok: null, detail: 'Still open: nothing to check yet' });
    return { chain, events: events.length, sealed: false, checks, valid: chain.ok };
  }

  const p = seal.payload as unknown as SealPayload;
  const before = events[seal.seq - 2];
  const rootOk = !!before && p.root === before.hash && p.count === seal.seq - 1;
  checks.push({
    id: 'root',
    label: 'Seal covers every record before it',
    ok: rootOk,
    detail: rootOk ? `Root ${p.root.slice(0, 12)}… over ${p.count} records` : 'Sealed root does not match the chain',
  });

  const commitOk = (await commitToSalt(p.saltHex)) === open.payload.sampleCommit;
  checks.push({
    id: 'commit',
    label: 'Spot-check salt matches what was committed at the start',
    ok: commitOk,
    detail: commitOk ? 'Nobody could have known the sample before the session closed' : 'Salt differs from the commitment',
  });

  // Read the mode from the hashed open event, not the unhashed header, so it can't be flipped.
  if (open.payload.mode !== 'school') {
    const { onTime, deferred } = claimsBefore(events, seal.seq);
    const expected = await drawSample(p.root, p.saltHex, onTime, sampleSize(onTime.length));
    const sampleOk =
      expected.join(',') === [...p.sample].sort().join(',') && deferred.join(',') === [...p.deferred].sort().join(',');
    checks.push({
      id: 'sample',
      label: 'Spot-check names were drawn fairly',
      ok: sampleOk,
      detail: sampleOk
        ? `${p.sample.length} drawn at random${p.deferred.length ? `, ${p.deferred.length} offline check-ins always checked` : ''}`
        : 'The recorded sample is not the one the protocol produces',
    });
  }

  let sigOk: boolean | null = null;
  if (exp.serverKey?.publicJwk) {
    const { keyId: _k, signature, ...rest } = p;
    void _k;
    sigOk = await verifyMessage(exp.serverKey.publicJwk, sealMessage(seal.sessionId, rest), signature);
  }
  checks.push({
    id: 'signature',
    label: 'Seal is signed by the server key',
    ok: sigOk,
    detail: sigOk === null ? 'No server key included' : sigOk ? `Key ${exp.serverKey?.keyId}` : 'Signature does not verify',
  });

  const valid = checks.every((c) => c.ok !== false);
  return { chain, events: events.length, sealed: true, checks, valid };
}
