import 'server-only';
import { and, desc, eq } from 'drizzle-orm';
import { isP256PublicJwk, randomId } from '@/lib/protocol';
import type { DB, Executor } from '../db';
import { deviceRequests, devices, students } from '../db/schema';
import { env } from '../env';
import { fail } from '../http';
import { isUniqueViolation } from './sessions';

export const DEVICE_ID = /^dev_[2-9a-hjkmnp-z]{12}$/;

export async function deviceStatus(db: Executor, studentId: string) {
  const [active] = await db
    .select({ id: devices.id, label: devices.label, createdAt: devices.createdAt })
    .from(devices)
    .where(and(eq(devices.studentId, studentId), eq(devices.status, 'active')));
  const [pending] = await db
    .select({ id: deviceRequests.id, deviceId: deviceRequests.deviceId, createdAt: deviceRequests.createdAt })
    .from(deviceRequests)
    .where(and(eq(deviceRequests.studentId, studentId), eq(deviceRequests.status, 'pending')));
  return { active: active ?? null, pending: pending ?? null };
}

function checkKey(deviceId: string, jwk: unknown) {
  if (!DEVICE_ID.test(deviceId)) fail(400, 'invalid_device', 'Malformed device id.');
  if (!isP256PublicJwk(jwk)) fail(400, 'invalid_key', 'Expected a bare P-256 public key.');
}

/** First phone for this student: becomes active immediately. */
export async function enrollDevice(db: DB, opts: { studentId: string; deviceId: string; publicJwk: unknown; label: string }) {
  checkKey(opts.deviceId, opts.publicJwk);
  const { active } = await deviceStatus(db, opts.studentId);
  if (active) fail(409, 'device_exists', 'Your account is already linked to another phone.');
  try {
    await db.insert(devices).values({
      id: opts.deviceId,
      studentId: opts.studentId,
      publicKeyJwk: opts.publicJwk as JsonWebKey,
      label: opts.label.slice(0, 60),
      status: 'active',
    });
  } catch (err) {
    if (isUniqueViolation(err)) fail(409, 'device_exists', 'Your account is already linked to another phone.');
    throw err;
  }
  return { deviceId: opts.deviceId, status: 'active' as const };
}

/**
 * A new phone replaces the old one only after someone other than the student approves it.
 * Otherwise "one device per student" is meaningless: a friend's phone could just be added.
 */
export async function requestDeviceChange(
  db: DB,
  opts: { studentId: string; deviceId: string; publicJwk: unknown; label: string; reason: string },
) {
  checkKey(opts.deviceId, opts.publicJwk);
  const id = `dreq_${randomId(10)}`;
  try {
    await db.insert(deviceRequests).values({
      id,
      deviceId: opts.deviceId,
      studentId: opts.studentId,
      publicKeyJwk: opts.publicJwk as JsonWebKey,
      label: opts.label.slice(0, 60),
      reason: opts.reason.slice(0, 300),
    });
  } catch (err) {
    if (isUniqueViolation(err)) fail(409, 'request_pending', 'You already have a request waiting for approval.');
    throw err;
  }
  if (env.demoMode) {
    await applyDeviceChange(db, id, null, true);
    return { requestId: id, status: 'approved' as const };
  }
  return { requestId: id, status: 'pending' as const };
}

async function applyDeviceChange(db: DB, requestId: string, adminId: string | null, approve: boolean) {
  await db.transaction(async (tx) => {
    const [req] = await tx.select().from(deviceRequests).where(eq(deviceRequests.id, requestId)).for('update');
    if (!req || req.status !== 'pending') fail(404, 'request_not_found', 'This request was already handled.');
    await tx
      .update(deviceRequests)
      .set({ status: approve ? 'approved' : 'denied', decidedBy: adminId, decidedAt: new Date() })
      .where(eq(deviceRequests.id, requestId));
    if (!approve) return;
    await tx
      .update(devices)
      .set({ status: 'revoked', revokedAt: new Date() })
      .where(and(eq(devices.studentId, req.studentId), eq(devices.status, 'active')));
    await tx.insert(devices).values({
      id: req.deviceId,
      studentId: req.studentId,
      publicKeyJwk: req.publicKeyJwk,
      label: req.label,
      status: 'active',
    });
  });
}

export async function decideDeviceRequest(
  db: DB,
  opts: { adminId: string; institutionId: string; requestId: string; approve: boolean },
) {
  const [row] = await db
    .select({ institutionId: students.institutionId })
    .from(deviceRequests)
    .innerJoin(students, eq(students.id, deviceRequests.studentId))
    .where(eq(deviceRequests.id, opts.requestId));
  if (!row || row.institutionId !== opts.institutionId) fail(404, 'request_not_found', 'Request not found.');
  await applyDeviceChange(db, opts.requestId, opts.adminId, opts.approve);
}

export async function pendingDeviceRequests(db: Executor, institutionId: string) {
  return db
    .select({
      id: deviceRequests.id,
      reason: deviceRequests.reason,
      label: deviceRequests.label,
      createdAt: deviceRequests.createdAt,
      studentName: students.name,
      rollNo: students.rollNo,
    })
    .from(deviceRequests)
    .innerJoin(students, eq(students.id, deviceRequests.studentId))
    .where(and(eq(students.institutionId, institutionId), eq(deviceRequests.status, 'pending')))
    .orderBy(desc(deviceRequests.createdAt));
}
