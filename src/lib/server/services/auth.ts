import 'server-only';
import { and, desc, eq, gt, isNull, lt } from 'drizzle-orm';
import { randomId, sha256Hex, timingSafeEqual } from '@/lib/protocol';
import type { DB, Executor } from '../db';
import { authSessions, otpCodes, students, users } from '../db/schema';
import { keyedHash, newOtpCode, newSecretToken } from '../crypto';
import { env } from '../env';
import { fail } from '../http';
import { notifier } from '../notify';
import { rateLimit } from '../rate-limit';

export const SESSION_DAYS = 14;
const OTP_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;

export type CurrentUser = typeof users.$inferSelect & { studentId: string | null };

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Step 1 of sign-in. The response is the same whether or not the address belongs to an account,
 * so the form can't be used to discover who is enrolled. (Demo mode returns the code itself.)
 */
export async function requestCode(db: DB, rawEmail: string, ip: string): Promise<{ devCode?: string }> {
  const email = normalizeEmail(rawEmail);
  await rateLimit(db, `otp:ip:${ip}`, 30, 3600);
  // Demo accounts are shared by everyone trying the demo, so only the per-IP limit stays strict there.
  await rateLimit(db, `otp:email:${email}`, env.demoMode ? 100 : 5, 900);

  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user || user.disabledAt) return {};

  const code = newOtpCode();
  await db
    .update(otpCodes)
    .set({ consumedAt: new Date() })
    .where(and(eq(otpCodes.email, email), isNull(otpCodes.consumedAt)));
  await db.insert(otpCodes).values({
    id: `otp_${randomId(12)}`,
    email,
    codeHash: await keyedHash('otp', `${email}|${code}`),
    expiresAt: new Date(Date.now() + OTP_MINUTES * 60_000),
  });
  if (env.demoMode) return { devCode: code };
  await notifier(db).email(
    email,
    'Your Upasthiti sign-in code',
    `Your code is ${code}. It expires in ${OTP_MINUTES} minutes. If you didn't ask for it, ignore this email.`,
  );
  return {};
}

/** Step 2: check the code, then mint a session. Returns the raw cookie token (stored only as a hash). */
function invalid(): never {
  fail(400, 'invalid_code', "That code isn't right, or it has expired. Ask for a new one.");
}

export async function verifyCode(db: DB, rawEmail: string, code: string, userAgent: string | null) {
  const email = normalizeEmail(rawEmail);
  await rateLimit(db, `otp:verify:${email}`, env.demoMode ? 200 : 10, 900);
  const [row] = await db
    .select()
    .from(otpCodes)
    .where(and(eq(otpCodes.email, email), isNull(otpCodes.consumedAt), gt(otpCodes.expiresAt, new Date())))
    .orderBy(desc(otpCodes.createdAt))
    .limit(1);
  if (!row) invalid();

  const attempts = row.attempts + 1;
  await db
    .update(otpCodes)
    .set({ attempts, consumedAt: attempts >= OTP_MAX_ATTEMPTS ? new Date() : null })
    .where(eq(otpCodes.id, row.id));
  const ok = timingSafeEqual(row.codeHash, await keyedHash('otp', `${email}|${code.trim()}`));
  if (!ok) invalid();

  await db.update(otpCodes).set({ consumedAt: new Date() }).where(eq(otpCodes.id, row.id));
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user || user.disabledAt) invalid();
  return { user, token: await createAuthSession(db, user.id, userAgent) };
}

export async function createAuthSession(db: Executor, userId: string, userAgent: string | null): Promise<string> {
  const token = newSecretToken(32);
  await db.insert(authSessions).values({
    id: await sha256Hex(token),
    userId,
    expiresAt: new Date(Date.now() + SESSION_DAYS * 86400_000),
    userAgent: userAgent?.slice(0, 200) ?? null,
  });
  // Opportunistic cleanup keeps the table small without a cron job.
  await db.delete(authSessions).where(lt(authSessions.expiresAt, new Date()));
  return token;
}

export async function userFromToken(db: Executor, token: string | undefined): Promise<CurrentUser | null> {
  if (!token || token.length > 100) return null;
  const id = await sha256Hex(token);
  const [row] = await db
    .select({ s: authSessions, u: users, studentId: students.id })
    .from(authSessions)
    .innerJoin(users, eq(users.id, authSessions.userId))
    .leftJoin(students, eq(students.userId, users.id))
    .where(eq(authSessions.id, id));
  if (!row || row.s.expiresAt < new Date() || row.u.disabledAt) return null;
  // Sliding expiry, written at most once an hour.
  if (Date.now() - row.s.lastSeenAt.getTime() > 3600_000) {
    await db
      .update(authSessions)
      .set({ lastSeenAt: new Date(), expiresAt: new Date(Date.now() + SESSION_DAYS * 86400_000) })
      .where(eq(authSessions.id, id));
  }
  return { ...row.u, studentId: row.studentId };
}

export async function destroyAuthSession(db: Executor, token: string | undefined) {
  if (token) await db.delete(authSessions).where(eq(authSessions.id, await sha256Hex(token)));
}
