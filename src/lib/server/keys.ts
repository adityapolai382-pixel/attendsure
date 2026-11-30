import 'server-only';
import { eq } from 'drizzle-orm';
import { ECDSA, randomBytes, randomId, signMessage, fromB64url, toB64url } from '@/lib/protocol';
import type { Executor } from './db';
import { serverKeys, teacherKeys } from './db/schema';
import { decryptField, encryptField } from './crypto';

/** Per-teacher HMAC root key. Created on first use, stored encrypted, never sent to a client. */
export async function getTeacherKey(db: Executor, teacherId: string): Promise<Uint8Array> {
  const aad = `teacher_key:${teacherId}`;
  const [row] = await db.select().from(teacherKeys).where(eq(teacherKeys.teacherId, teacherId));
  if (row) return fromB64url(await decryptField('teacher_key', row.keyEnc, aad));
  const key = randomBytes(32);
  await db
    .insert(teacherKeys)
    .values({ teacherId, keyEnc: await encryptField('teacher_key', toB64url(key), aad) })
    .onConflictDoNothing();
  const [again] = await db.select().from(teacherKeys).where(eq(teacherKeys.teacherId, teacherId));
  return fromB64url(await decryptField('teacher_key', again.keyEnc, aad));
}

export interface SealKey {
  id: string;
  publicJwk: JsonWebKey;
  privateKey: CryptoKey;
}

let cached: Promise<SealKey> | undefined;

/** The server's ECDSA P-256 key that signs session seals. Auditors verify with the public half. */
export function getSealKey(db: Executor): Promise<SealKey> {
  if (!cached) {
    cached = loadOrCreateSealKey(db).catch((e) => {
      cached = undefined;
      throw e;
    });
  }
  return cached;
}

async function loadOrCreateSealKey(db: Executor): Promise<SealKey> {
  let [row] = await db.select().from(serverKeys).where(eq(serverKeys.active, true)).limit(1);
  if (!row) {
    const id = `sk_${randomId(8)}`;
    const pair = await crypto.subtle.generateKey(ECDSA, true, ['sign', 'verify']);
    const priv = await crypto.subtle.exportKey('jwk', pair.privateKey);
    const pub = await crypto.subtle.exportKey('jwk', pair.publicKey);
    const publicJwk = { kty: pub.kty, crv: pub.crv, x: pub.x, y: pub.y };
    await db.insert(serverKeys).values({
      id,
      publicJwk,
      privateJwkEnc: await encryptField('server_key', JSON.stringify(priv), `server_key:${id}`),
    });
    [row] = await db.select().from(serverKeys).where(eq(serverKeys.id, id));
  }
  const privJwk = JSON.parse(await decryptField('server_key', row.privateJwkEnc, `server_key:${row.id}`));
  const privateKey = await crypto.subtle.importKey('jwk', privJwk, ECDSA, false, ['sign']);
  return { id: row.id, publicJwk: row.publicJwk, privateKey };
}

export async function signWithSealKey(db: Executor, message: string) {
  const key = await getSealKey(db);
  return { keyId: key.id, signature: await signMessage(key.privateKey, message) };
}

/** For tests: forget the cached key when the database is swapped. */
export function resetKeyCache() {
  cached = undefined;
}
