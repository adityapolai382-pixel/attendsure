import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { Logo } from '@/components/ui';
import { pageUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import { institutions } from '@/lib/server/db/schema';
import { env } from '@/lib/server/env';
import { NavLinks, MobileTabs, UserMenu, type NavItem } from './nav';
import { QueueFlusher } from './QueueFlusher';

export const dynamic = 'force-dynamic';

const NAV: Record<string, NavItem[]> = {
  teacher: [{ href: '/app/teacher', label: 'Classes', icon: 'classes' }],
  student: [
    { href: '/app/student', label: 'Attendance', icon: 'home' },
    { href: '/app/student/scan', label: 'Check in', icon: 'scan' },
    { href: '/app/student/device', label: 'This phone', icon: 'phone' },
  ],
  admin: [{ href: '/app/admin', label: 'Overview', icon: 'home' }],
  auditor: [
    { href: '/app/auditor', label: 'Overview', icon: 'home' },
    { href: '/verify', label: 'Verify a log', icon: 'verify' },
  ],
};

const ROLE_LABEL = { teacher: 'Teacher', student: 'Student', admin: 'Head of department', auditor: 'District auditor' };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await pageUser();
  const db = await getDb();
  const [inst] = user.institutionId
    ? await db.select({ name: institutions.name }).from(institutions).where(eq(institutions.id, user.institutionId))
    : [];
  const items = NAV[user.role];

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur supports-[backdrop-filter]:bg-canvas/75">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link href="/app" aria-label="Upasthiti, home">
            <Logo />
          </Link>
          <NavLinks items={items} className="hidden sm:flex" />
          <div className="ml-auto flex items-center gap-3">
            {env.demoMode && (
              <span className="hidden rounded-md border border-line px-2 py-0.5 text-xs text-muted md:inline">Demo data</span>
            )}
            <UserMenu name={user.name} detail={inst?.name ?? ROLE_LABEL[user.role]} role={ROLE_LABEL[user.role]} />
          </div>
        </div>
      </header>
      <main id="main" className={`mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 ${user.role === 'student' ? 'pb-24 sm:pb-8' : ''}`}>
        {children}
      </main>
      {user.role === 'student' && (
        <>
          <MobileTabs items={items} />
          <QueueFlusher userId={user.id} />
        </>
      )}
    </div>
  );
}
