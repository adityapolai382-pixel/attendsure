import { NextResponse, type NextRequest } from 'next/server';

/**
 * Runs on every request, at the edge:
 * 1. CSRF: state-changing API calls must come from our own origin. Cookies are SameSite=Lax as
 *    well; this is the second lock on the same door.
 * 2. A per-request nonce for a strict Content-Security-Policy, so an injected <script> can't run.
 */

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function middleware(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith('/api/') && MUTATING.has(req.method)) {
    const origin = req.headers.get('origin');
    const site = req.headers.get('sec-fetch-site');
    if ((origin && origin !== req.nextUrl.origin) || site === 'cross-site') {
      return NextResponse.json({ error: { code: 'bad_origin', message: 'Cross-site request blocked.' } }, { status: 403 });
    }
  }

  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV !== 'production';
  const csp = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? ` 'unsafe-eval'` : ''}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' blob: data:`,
    `font-src 'self'`,
    `connect-src 'self'`,
    `media-src 'self' blob:`,
    `worker-src 'self'`,
    `manifest-src 'self'`,
    `frame-ancestors 'none'`,
    `base-uri 'none'`,
    `form-action 'self'`,
    `object-src 'none'`,
    dev ? '' : 'upgrade-insecure-requests',
  ]
    .filter(Boolean)
    .join('; ');

  const headers = new Headers(req.headers);
  headers.set('x-nonce', nonce);
  headers.set('Content-Security-Policy', csp);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set('Content-Security-Policy', csp);
  return res;
}

export const config = {
  matcher: [{ source: '/((?!_next/static|_next/image|favicon.ico|icon.svg|sw.js|offline-checkin|manifest.webmanifest).*)' }],
};
