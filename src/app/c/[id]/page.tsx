import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/ui';
import { currentUser } from '@/lib/server/auth';
import { CheckInFlow } from './CheckInFlow';

export const metadata: Metadata = { title: 'Check in', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Where the projected QR code points. Any phone camera app can open it. */
export default async function CheckInPage({ params, searchParams }: { params: { id: string }; searchParams: { s?: string; t?: string } }) {
  const user = await currentUser();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto w-full max-w-md px-5 py-5">
        <Link href={user ? '/app' : '/'}>
          <Logo />
        </Link>
      </header>
      <main id="main" className="mx-auto w-full max-w-md flex-1 px-5 pb-12">
        <CheckInFlow
          sessionId={params.id}
          slot={Number(searchParams.s)}
          token={searchParams.t ?? ''}
          user={user ? { id: user.id, role: user.role, studentId: user.studentId, name: user.name } : null}
        />
      </main>
    </div>
  );
}
