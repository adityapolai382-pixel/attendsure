import 'server-only';
import { NextResponse } from 'next/server';
import { z, ZodError, type ZodType } from 'zod';

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

/** Declared as a function (not an arrow) so TypeScript narrows types after calls to it. */
export function fail(status: number, code: string, message: string): never {
  throw new HttpError(status, code, message);
}

type Handler<P> = (req: Request, ctx: { params: P }) => Promise<unknown>;

/**
 * Wraps a route handler: JSON in, JSON out, typed errors, no stack traces leaked.
 * Every error body has the same shape: { error: { code, message } }.
 */
export function route<P = Record<string, string>>(fn: Handler<P>) {
  return async (req: Request, ctx: { params: P }) => {
    try {
      const out = await fn(req, ctx);
      if (out instanceof Response) return out;
      return NextResponse.json(out ?? { ok: true }, { headers: { 'Cache-Control': 'no-store' } });
    } catch (err) {
      // Next.js signals "this route is dynamic", redirects and not-found by throwing; let those through.
      const digest = (err as { digest?: unknown })?.digest;
      if (typeof digest === 'string' && (digest === 'DYNAMIC_SERVER_USAGE' || digest.startsWith('NEXT_'))) throw err;
      if (err instanceof HttpError) {
        return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
      }
      if (err instanceof ZodError) {
        const first = err.issues[0];
        return NextResponse.json(
          { error: { code: 'invalid_request', message: first ? `${first.path.join('.') || 'body'}: ${first.message}` : 'Invalid request' } },
          { status: 400 },
        );
      }
      console.error('[upasthiti] unhandled error', err);
      return NextResponse.json({ error: { code: 'server_error', message: 'Something went wrong on our side.' } }, { status: 500 });
    }
  };
}

export async function readJson<T>(req: Request, schema: ZodType<T>): Promise<T> {
  const len = Number(req.headers.get('content-length') ?? 0);
  if (len > 256 * 1024) fail(413, 'too_large', 'Request body is too large.');
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    fail(400, 'invalid_json', 'Request body must be JSON.');
  }
  return schema.parse(body);
}

export function clientIp(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'local';
}

export { z };
