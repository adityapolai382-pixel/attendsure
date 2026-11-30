import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getDb } from './db';
import type { Role } from './db/schema';
import { env } from './env';
import { fail } from './http';
import { SESSION_DAYS, userFromToken, type CurrentUser } from './services/auth';

/**
 * `__Host-` cookies are only accepted over HTTPS, with Path=/ and no Domain, so a sibling
 * subdomain can't plant or read them. Local http://localhost development uses a plain name.
 */
export const SESSION_COOKIE = env.isProd ? '__Host-upasthiti' : 'upasthiti_session';

export function setSessionCookie(token: string) {
  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  });
}

export function clearSessionCookie() {
  cookies().delete(SESSION_COOKIE);
}

export function sessionToken(): string | undefined {
  return cookies().get(SESSION_COOKIE)?.value;
}

export async function currentUser(): Promise<CurrentUser | null> {
  const db = await getDb();
  return userFromToken(db, sessionToken());
}

/** For route handlers: 401 if signed out, 403 if the role isn't allowed. */
export async function requireUser(...roles: Role[]): Promise<CurrentUser> {
  const user = await currentUser();
  if (!user) fail(401, 'signed_out', 'Please sign in again.');
  if (roles.length && !roles.includes(user.role)) fail(403, 'forbidden', "Your account can't do that.");
  return user;
}

export async function requireStudent(): Promise<CurrentUser & { studentId: string }> {
  const user = await requireUser('student');
  if (!user.studentId) fail(403, 'forbidden', 'No student record is linked to this account.');
  return user as CurrentUser & { studentId: string };
}

/** For pages: redirect instead of throwing. */
export async function pageUser(...roles: Role[]): Promise<CurrentUser> {
  const user = await currentUser();
  if (!user) redirect('/signin');
  if (roles.length && !roles.includes(user.role)) redirect('/app');
  return user;
}
