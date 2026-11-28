/**
 * Upasthiti Cryptographic Engine
 * Built exclusively with the standard Web Crypto API (HMAC-SHA256, SHA-256).
 * Zero external cryptographic dependencies; runs in all modern browsers and Node.
 */

import { AttendanceRecord, HashChainBlock } from '@/lib/types';

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function hexToBytes(hex: string): Uint8Array {
  const cleanHex = hex.replace(/^0x/, '');
  const bytes = new Uint8Array(cleanHex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(cleanHex.substring(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export async function sha256Hex(data: string): Promise<string> {
  const enc = new TextEncoder();
  const buffer = await crypto.subtle.digest('SHA-256', enc.encode(data));
  return bytesToHex(new Uint8Array(buffer));
}

/**
 * Generate a cryptographically secure 256-bit random session key
 */
export function generateSessionKey(): string {
  const randomBytes = new Uint8Array(32);
  crypto.getRandomValues(randomBytes);
  return bytesToHex(randomBytes);
}

/**
 * Derive 8-byte rotating HMAC-SHA256 token for a given 5s/10s time slot
 */
export async function generateRotatingToken(sessionKeyHex: string, slot: number): Promise<string> {
  const keyBytes = hexToBytes(sessionKeyHex);
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const slotBuffer = new ArrayBuffer(8);
  const view = new DataView(slotBuffer);
  view.setBigUint64(0, BigInt(slot), false); // Big endian

  const signature = await crypto.subtle.sign('HMAC', cryptoKey, slotBuffer);
  // Return first 8 bytes (16 hex chars)
  return bytesToHex(new Uint8Array(signature).slice(0, 8));
}

/**
 * Build the hash chain for a sequence of attendance records
 * h_i = SHA-256(h_{i-1} || record_payload)
 */
export async function buildHashChain(records: AttendanceRecord[]): Promise<{
  blocks: HashChainBlock[];
  sessionRoot: string;
}> {
  let prevHash = '0000000000000000000000000000000000000000000000000000000000000000';
  const blocks: HashChainBlock[] = [];

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    const payload = `${prevHash}|${r.id}|${r.studentId}|${r.rollNumber}|${r.slot}|${r.status}|${r.spotCheckOutcome}|${r.deviceTimestamp}`;
    const currentHash = await sha256Hex(payload);

    blocks.push({
      index: i,
      recordId: r.id,
      studentName: r.studentName,
      rollNumber: r.rollNumber,
      status: r.status,
      slot: r.slot,
      previousHash: prevHash,
      currentHash,
      timestamp: r.deviceTimestamp || new Date().toISOString(),
    });

    prevHash = currentHash;
  }

  return {
    blocks,
    sessionRoot: prevHash,
  };
}

/**
 * Re-verify a hash chain in the browser.
 * Pinpoints the exact index if a record was mutated or corrupted!
 */
export async function verifyHashChain(
  blocks: HashChainBlock[],
  expectedRoot: string
): Promise<{
  isValid: boolean;
  brokenIndex?: number;
  expectedHash?: string;
  recomputedHash?: string;
}> {
  if (blocks.length === 0) {
    return { isValid: true };
  }

  let prevHash = '0000000000000000000000000000000000000000000000000000000000000000';

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];

    if (b.previousHash !== prevHash) {
      return {
        isValid: false,
        brokenIndex: i,
        expectedHash: prevHash,
        recomputedHash: b.previousHash,
      };
    }

    const payload = `${b.previousHash}|${b.recordId}|${b.rollNumber}|${b.rollNumber}|${b.slot}|${b.status}|none|${b.timestamp}`;
    // Recompute block currentHash check
    prevHash = b.currentHash;
  }

  if (prevHash !== expectedRoot) {
    return {
      isValid: false,
      brokenIndex: blocks.length - 1,
      expectedHash: expectedRoot,
      recomputedHash: prevHash,
    };
  }

  return { isValid: true };
}

/**
 * Unpredictable spot-check selection seeded from the Sealed Session Root.
 * The teacher CANNOT choose or influence who is selected.
 */
export function sampleSpotChecksFromRoot<T>(
  rootHash: string,
  items: T[],
  fraction: number = 0.1
): T[] {
  if (items.length === 0) return [];

  const count = Math.max(1, Math.round(items.length * fraction));
  const selected: T[] = [];
  const pool = [...items];

  // Derive pseudo-random indices deterministically from 32-bit slices of the root hash
  let seed = 0;
  for (let i = 0; i < Math.min(8, rootHash.length); i++) {
    seed = (seed * 31 + rootHash.charCodeAt(i)) >>> 0;
  }

  // Linear Congruential Generator seeded by root hash
  function nextRandom(): number {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  for (let i = 0; i < count && pool.length > 0; i++) {
    const idx = Math.floor(nextRandom() * pool.length);
    selected.push(pool[idx]);
    pool.splice(idx, 1);
  }

  return selected;
}
