import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/ui';
import { currentUser } from '@/lib/server/auth';
import { DEMO_ACCOUNTS, DEMO_GUARDIAN_TOKEN } from '@/lib/server/demo-accounts';
import { env } from '@/lib/server/env';
import { SignInForm } from './SignInForm';

export const metadata: Metadata = { title: 'Sign in' };
export const dynamic = 'force-dynamic';

export default async function SignInPage({ searchParams }: { searchParams: { next?: string } }) {
  if (await currentUser()) redirect('/app');
  const next = searchParams.next?.startsWith('/') && !searchParams.next.startsWith('//') ? searchParams.next : '/app';
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto w-full max-w-5xl px-5 py-5">
        <Link href="/" aria-label="Upasthiti home">
          <Logo />
        </Link>
      </header>
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-5 pb-16 pt-4 sm:pt-12">
        <SignInForm
          next={next}
          demo={
            env.demoMode
              ? { accounts: DEMO_ACCOUNTS.map((a) => ({ ...a })), guardianLink: `/g/${DEMO_GUARDIAN_TOKEN}` }
              : null
          }
        />
      </main>
    </div>
  );
}
