/**
 * Rotating proximity token.
 *
 *   K_s      = HMAC-SHA256(K_teacher, "upasthiti/session/v1|" + sessionId)
 *   token(s) = base64url( HMAC-SHA256(K_s, uint64be(slot))[0..8] )
 *   slot     = floor(unixMillis / (slotSeconds * 1000))
 *
 * K_teacher never leaves the server. The teacher's hub receives only K_s for the session it is
 * running, so it can keep rotating the code with no connectivity, and a leaked K_s exposes one
 * class, not a teacher's whole history.
 */

import { buf, fromB64url, toB64url, utf8 } from './encoding';

export const DEFAULT_SLOT_SECONDS = 10;
/** Online claims may be at most this many slots old (the code on screen + one grace slot). */
export const MAX_ONLINE_LAG_SLOTS = 2;

export function slotAt(ms: number, slotSeconds = DEFAULT_SLOT_SECONDS): number {
  return Math.floor(ms / (slotSeconds * 1000));
}

export function slotStartMs(slot: number, slotSeconds = DEFAULT_SLOT_SECONDS): number {
  return slot * slotSeconds * 1000;
}

async function hmac(key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey('raw', buf(key), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
  ]);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, buf(data)));
}

export async function deriveSessionKey(teacherKey: Uint8Array, sessionId: string): Promise<Uint8Array> {
  return hmac(teacherKey, utf8.encode(`upasthiti/session/v1|${sessionId}`));
}

function u64be(n: number): Uint8Array {
  const b = new Uint8Array(8);
  new DataView(b.buffer).setBigUint64(0, BigInt(n), false);
  return b;
}

export async function rotatingToken(sessionKey: Uint8Array, slot: number): Promise<string> {
  const mac = await hmac(sessionKey, u64be(slot));
  return toB64url(mac.slice(0, 8)); // 11 chars
}

export function sessionKeyToString(key: Uint8Array): string {
  return toB64url(key);
}

export function sessionKeyFromString(s: string): Uint8Array {
  return fromB64url(s);
}

/** What the projected QR encodes: a normal https link, so any phone camera app can open it. */
export function checkInUrl(origin: string, sessionId: string, slot: number, token: string): string {
  return `${origin}/c/${sessionId}?s=${slot}&t=${token}`;
}

export function parseCheckInUrl(raw: string): { sessionId: string; slot: number; token: string } | null {
  try {
    const url = new URL(raw);
    const m = url.pathname.match(/^\/c\/([a-z0-9]{6,32})\/?$/);
    const slot = Number(url.searchParams.get('s'));
    const token = url.searchParams.get('t') ?? '';
    if (!m || !Number.isSafeInteger(slot) || !/^[A-Za-z0-9_-]{11}$/.test(token)) return null;
    return { sessionId: m[1], slot, token };
  } catch {
    return null;
  }
}
