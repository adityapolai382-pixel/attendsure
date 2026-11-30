'use client';

import Dexie, { type Table } from 'dexie';
import { exportPublicJwk, generateDeviceKey, randomId, signClaim, toB64url, randomBytes, type ClaimFields } from '@/lib/protocol';
import { api, ApiError } from './api';

/**
 * What lives on the student's phone (IndexedDB):
 * - one non-extractable P-256 key pair per signed-in account. Page scripts can ask it to sign,
 *   but nothing (including this code) can read the private key out;
 * - a queue of claims signed while offline, sent when the connection comes back.
 *
 * public/offline-checkin.js reads and writes these same stores without Dexie, so a check-in
 * still works when the page itself can't load from the network. Keep the schemas in step.
 */

export interface DeviceRecord {
  userId: string;
  studentId: string;
  deviceId: string;
  keyPair: CryptoKeyPair;
  label: string;
  createdAt: number;
}

export interface QueuedClaim {
  id: string;
  userId: string;
  sessionId: string;
  fields: ClaimFields;
  signature: string;
  createdAt: number;
}

class LocalStore extends Dexie {
  devices!: Table<DeviceRecord, string>;
  queue!: Table<QueuedClaim, string>;
  meta!: Table<{ key: string; value: string }, string>;
  constructor() {
    super('upasthiti');
    this.version(1).stores({ devices: 'userId', queue: 'id, createdAt', meta: 'key' });
  }
}

let store: LocalStore | null = null;
const local = () => (store ??= new LocalStore());

export function guessLabel(): string {
  const ua = navigator.userAgent;
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iPhone' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'Device';
  const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'browser';
  return `${os} · ${br}`;
}

export async function getLocalDevice(userId: string) {
  return (await local().devices.get(userId)) ?? null;
}

export async function rememberUser(userId: string) {
  await local().meta.put({ key: 'lastUserId', value: userId });
}

/** Create a key on this phone and register its public half. Falls back to a change request. */
export async function setUpThisPhone(opts: { userId: string; studentId: string; reason?: string }) {
  const keyPair = await generateDeviceKey();
  const deviceId = `dev_${randomId(12)}`;
  const label = guessLabel();
  const publicJwk = await exportPublicJwk(keyPair.publicKey);
  let status: 'active' | 'pending' | 'approved';
  if (opts.reason) {
    const r = await api<{ status: 'pending' | 'approved' }>('/api/devices/requests', {
      body: { deviceId, publicJwk, label, reason: opts.reason },
    });
    status = r.status;
  } else {
    await api('/api/devices', { body: { deviceId, publicJwk, label } });
    status = 'active';
  }
  await local().devices.put({ userId: opts.userId, studentId: opts.studentId, deviceId, keyPair, label, createdAt: Date.now() });
  await rememberUser(opts.userId);
  return { deviceId, status };
}

export async function forgetThisPhone(userId: string) {
  await local().devices.delete(userId);
}

export async function signClaimHere(device: DeviceRecord, sessionId: string, slot: number, token: string) {
  const fields: ClaimFields = {
    sessionId,
    studentId: device.studentId,
    deviceId: device.deviceId,
    slot,
    token,
    nonce: toB64url(randomBytes(12)),
    deviceTime: new Date().toISOString(),
  };
  return { fields, signature: await signClaim(device.keyPair.privateKey, fields) };
}

export async function enqueue(userId: string, fields: ClaimFields, signature: string) {
  await local().queue.put({ id: `${fields.sessionId}:${fields.studentId}`, userId, sessionId: fields.sessionId, fields, signature, createdAt: Date.now() });
}

export async function queuedFor(userId: string) {
  return local().queue.filter((q) => q.userId === userId).toArray();
}

export async function sendClaim(fields: ClaimFields, signature: string, deferred: boolean) {
  return api<{ classCode?: string; classTitle?: string; late: boolean; deferred: boolean; at: string }>(
    `/api/sessions/${fields.sessionId}/claims`,
    {
      body: {
        deviceId: fields.deviceId,
        slot: fields.slot,
        token: fields.token,
        nonce: fields.nonce,
        deviceTime: fields.deviceTime,
        signature,
        deferred,
      },
    },
  );
}

/** Send anything that was signed while offline. Permanent rejections are dropped, network errors kept. */
export async function flushQueue(userId: string): Promise<{ sent: number; dropped: string[] }> {
  const items = await queuedFor(userId);
  let sent = 0;
  const dropped: string[] = [];
  for (const q of items) {
    try {
      await sendClaim(q.fields, q.signature, true);
      sent++;
      await local().queue.delete(q.id);
    } catch (e) {
      if (e instanceof ApiError && e.status === 0) break; // still offline
      if (e instanceof ApiError && e.status === 401) break; // signed out; keep for later
      if (e instanceof ApiError && e.code !== 'already_checked_in') dropped.push(e.message);
      await local().queue.delete(q.id);
    }
  }
  return { sent, dropped };
}
