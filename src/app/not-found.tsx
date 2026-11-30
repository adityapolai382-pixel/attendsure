import Link from 'next/link';
import { ButtonLink, Logo } from '@/components/ui';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-5">
      <Link href="/">
        <Logo />
      </Link>
      <main id="main" className="flex flex-1 flex-col justify-center pb-24">
        <p className="text-sm text-muted">404</p>
        <h1 className="mt-1 text-2xl font-semibold">Nothing here</h1>
        <p className="mt-2 text-muted">The page doesn&apos;t exist, or you don&apos;t have access to it.</p>
        <ButtonLink href="/app" variant="secondary" className="mt-6 w-fit">
          Go to Upasthiti
        </ButtonLink>
      </main>
    </div>
  );
}
