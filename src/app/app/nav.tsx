'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { BookOpen, Home, LogOut, ScanLine, ShieldCheck, Smartphone } from 'lucide-react';
import { api } from '@/lib/client/api';
import { cn, initials } from '@/lib/utils';

export interface NavItem {
  href: string;
  label: string;
  icon: 'home' | 'scan' | 'phone' | 'classes' | 'verify';
}

const ICONS = { home: Home, scan: ScanLine, phone: Smartphone, classes: BookOpen, verify: ShieldCheck };

function isActive(pathname: string, href: string) {
  if (href === '/app/student') return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks({ items, className }: { items: NavItem[]; className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className={cn('items-center gap-1', className)}>
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'rounded-md px-3 py-1.5 text-sm',
              active ? 'bg-subtle font-medium text-fg' : 'text-muted hover:text-fg',
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileTabs({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
    >
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
        {items.map((item) => {
          const Icon = ICONS[item.icon];
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn('flex flex-col items-center gap-0.5 py-2.5 text-xs', active ? 'text-accent-fg' : 'text-muted')}
              >
                <Icon className="size-5" aria-hidden="true" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function UserMenu({ name, detail, role }: { name: string; detail: string; role: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  async function signOut() {
    await api('/api/auth/sign-out', { method: 'POST' }).catch(() => {});
    router.replace('/signin');
    router.refresh();
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-subtle"
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-fg text-xs font-semibold text-canvas">
          {initials(name)}
        </span>
        <span className="hidden text-sm md:inline">{name}</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-64 animate-fade-in rounded-xl border border-line bg-surface p-1.5 shadow-pop">
          <div className="px-3 py-2">
            <p className="text-sm font-medium">{name}</p>
            <p className="text-sm text-muted">{role}</p>
            <p className="truncate text-xs text-faint">{detail}</p>
          </div>
          <div className="my-1 border-t border-line" />
          <button
            role="menuitem"
            type="button"
            onClick={signOut}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted hover:bg-subtle hover:text-fg"
          >
            <LogOut className="size-4" aria-hidden="true" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
