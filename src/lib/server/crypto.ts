import 'server-only';
import { buf, fromB64url, randomBytes, toB64url, toHex, utf8 } from '@/lib/protocol';
import { env } from './env';

/**
 * Field-level encryption and keyed hashing for data at rest.
 *
 * One 256-bit master key (UPASTHITI_MASTER_KEY) is stretched with HKDF into a separate key per
 * purpose, so the key that encrypts guardian phone numbers is not the key that peppers OTPs.
 * Ciphertexts are AES-256-GCM with the row's identity as associated data: copying an
 * encrypted phone number onto another student's row makes it fail to decrypt.
 */

const DEV_MASTER_KEY = 'dev-only-master-key-do-not-use-in-production';
let warned = false;

function masterKeyMaterial(): Uint8Array {
  if (env.masterKey) {
    const bytes = fromB64url(env.masterKey.replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'));
    if (bytes.length !== 32) throw new Error('UPASTHITI_MASTER_KEY must be 32 bytes, base64-encoded');
    return bytes;
  }
  if (env.isProd) {
    throw new Error('UPASTHITI_MASTER_KEY is not set. Generate one with: npm run keygen');
  }
  if (!warned) {
    console.warn('[upasthiti] UPASTHITI_MASTER_KEY not set: using an insecure development key.');
    warned = true;
  }
  return utf8.encode(DEV_MASTER_KEY.padEnd(32, '.').slice(0, 32));
}

let baseKey: Promise<CryptoKey> | undefined;
const derived = new Map<string, Promise<CryptoKey>>();

function hkdfBase() {
  return (baseKey ??= crypto.subtle.importKey('raw', buf(masterKeyMaterial()), 'HKDF', false, ['deriveKey']));
}

function subkey(purpose: string, alg: 'AES-GCM' | 'HMAC'): Promise<CryptoKey> {
  const id = `${alg}:${purpose}`;
  let k = derived.get(id);
  if (!k) {
    k = hkdfBase().then((base) =>
      crypto.subtle.deriveKey(
        { name: 'HKDF', hash: 'SHA-256', salt: buf(utf8.encode('upasthiti/v1')), info: buf(utf8.encode(purpose)) },
        base,
        alg === 'AES-GCM' ? { name: 'AES-GCM', length: 256 } : { name: 'HMAC', hash: 'SHA-256', length: 256 },
        false,
        alg === 'AES-GCM' ? ['encrypt', 'decrypt'] : ['sign'],
      ),
    );
    derived.set(id, k);
  }
  return k;
}

export async function encryptField(purpose: string, plaintext: string, aad: string): Promise<string> {
  const key = await subkey(`enc:${purpose}`, 'AES-GCM');
  const iv = randomBytes(12);
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: buf(iv), additionalData: buf(utf8.encode(aad)) },
    key,
    buf(utf8.encode(plaintext)),
  );
  return `v1.${toB64url(iv)}.${toB64url(new Uint8Array(ct))}`;
}

export async function decryptField(purpose: string, ciphertext: string, aad: string): Promise<string> {
  const [v, iv, ct] = ciphertext.split('.');
  if (v !== 'v1' || !iv || !ct) throw new Error('unsupported ciphertext');
  const key = await subkey(`enc:${purpose}`, 'AES-GCM');
  const pt = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: buf(fromB64url(iv)), additionalData: buf(utf8.encode(aad)) },
    key,
    buf(fromB64url(ct)),
  );
  return new TextDecoder().decode(pt);
}

/** Keyed hash (HMAC-SHA256) for values that must be compared but never stored, like OTP codes. */
export async function keyedHash(purpose: string, value: string): Promise<string> {
  const key = await subkey(`mac:${purpose}`, 'HMAC');
  const mac = await crypto.subtle.sign('HMAC', key, buf(utf8.encode(value)));
  return toHex(new Uint8Array(mac));
}

/** Raw HMAC bytes (used to derive deterministic demo keys). */
export async function keyedBytes(purpose: string, value: string): Promise<Uint8Array> {
  const key = await subkey(`mac:${purpose}`, 'HMAC');
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, buf(utf8.encode(value))));
}

export function newSecretToken(bytes = 32): string {
  return toB64url(randomBytes(bytes));
}

/** Uniform 6-digit code (rejection sampling, no modulo bias). */
export function newOtpCode(): string {
  for (;;) {
    const b = randomBytes(4);
    const n = new DataView(b.buffer).getUint32(0);
    if (n < 4_294_000_000) return String(n % 1_000_000).padStart(6, '0');
  }
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return `••••••${digits.slice(-4)}`;
}

export function maskEmail(email: string): string {
  const [user, domain] = email.split('@');
  return `${user.slice(0, 2)}•••@${domain}`;
}
