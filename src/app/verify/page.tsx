import type { Metadata } from 'next';
import Link from 'next/link';
import { ButtonLink, Logo } from '@/components/ui';
import { currentUser } from '@/lib/server/auth';
import { Verifier } from './Verifier';

export const metadata: Metadata = { title: 'Verify a class log' };
export const dynamic = 'force-dynamic';

export default async function VerifyPage({ searchParams }: { searchParams: { session?: string } }) {
  const user = await currentUser();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-5">
          <Link href={user ? '/app' : '/'}>
            <Logo />
          </Link>
          {user ? (
            <ButtonLink href="/app" variant="ghost" size="sm">
              Back to app
            </ButtonLink>
          ) : (
            <ButtonLink href="/signin" variant="secondary" size="sm">
              Sign in
            </ButtonLink>
          )}
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-5 py-8">
        <h1 className="text-2xl font-semibold">Verify a class log</h1>
        <p className="mt-1 max-w-2xl text-muted">
          Every sealed class can be downloaded as a log. This page checks it without trusting our server: it recomputes every
          hash, checks the seal signature, and redraws the roll-call names. Nothing is uploaded.
        </p>
        <Verifier sessionId={searchParams.session ?? null} signedIn={!!user} />
      </main>
    </div>
  );
}
