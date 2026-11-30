/**
 * Device-signed attendance claims.
 *
 * Each student's browser holds one ECDSA P-256 key pair created with `extractable: false`,
 * so page scripts can use the private key but can never read or export it. Only the public
 * key is enrolled on the server, and one device per student is active at a time.
 */

import { buf, fromB64url, toB64url, utf8 } from './encoding';

export interface ClaimFields {
  sessionId: string;
  studentId: string;
  deviceId: string;
  slot: number;
  token: string;
  nonce: string;
  deviceTime: string; // ISO-8601, informational only: freshness comes from the token, not this clock
}

export const ECDSA = { name: 'ECDSA', namedCurve: 'P-256' } as const;
const SIGN = { name: 'ECDSA', hash: 'SHA-256' } as const;

export function claimMessage(c: ClaimFields): string {
  return [
    'upasthiti/claim/v1',
    c.sessionId,
    c.studentId,
    c.deviceId,
    String(c.slot),
    c.token,
    c.nonce,
    c.deviceTime,
  ].join('|');
}

export async function generateDeviceKey(): Promise<CryptoKeyPair> {
  return crypto.subtle.generateKey(ECDSA, false, ['sign', 'verify']);
}

export async function exportPublicJwk(key: CryptoKey): Promise<JsonWebKey> {
  const jwk = await crypto.subtle.exportKey('jwk', key);
  return { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y };
}

export async function signMessage(privateKey: CryptoKey, message: string): Promise<string> {
  const sig = await crypto.subtle.sign(SIGN, privateKey, buf(utf8.encode(message)));
  return toB64url(new Uint8Array(sig));
}

export async function verifyMessage(publicJwk: JsonWebKey, message: string, signature: string): Promise<boolean> {
  try {
    const key = await crypto.subtle.importKey('jwk', publicJwk, ECDSA, false, ['verify']);
    return await crypto.subtle.verify(SIGN, key, buf(fromB64url(signature)), buf(utf8.encode(message)));
  } catch {
    return false;
  }
}

export function signClaim(privateKey: CryptoKey, c: ClaimFields): Promise<string> {
  return signMessage(privateKey, claimMessage(c));
}

export function verifyClaim(publicJwk: JsonWebKey, c: ClaimFields, signature: string): Promise<boolean> {
  return verifyMessage(publicJwk, claimMessage(c), signature);
}

/** Validate that a JWK is a bare P-256 public key (no private part, no surprises). */
export function isP256PublicJwk(jwk: unknown): jwk is JsonWebKey {
  if (!jwk || typeof jwk !== 'object') return false;
  const k = jwk as Record<string, unknown>;
  const keys = Object.keys(k).sort().join(',');
  return (
    keys === 'crv,kty,x,y' &&
    k.kty === 'EC' &&
    k.crv === 'P-256' &&
    typeof k.x === 'string' &&
    typeof k.y === 'string' &&
    /^[A-Za-z0-9_-]{43}$/.test(k.x) &&
    /^[A-Za-z0-9_-]{43}$/.test(k.y)
  );
}
