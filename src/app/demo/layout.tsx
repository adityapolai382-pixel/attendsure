'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  UserCheck,
  GraduationCap,
  School,
  LayoutDashboard,
  Search,
  Users,
  Wifi,
  WifiOff,
  Sun,
  Moon,
  ArrowLeft,
} from 'lucide-react';
import { useUpasthitiStore, DemoRole, Locale } from '@/lib/store';
import { translations } from '@/lib/i18n';
import { OfflineBanner } from '@/components/shared/OfflineBanner';

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    setRole,
    locale,
    setLocale,
    theme,
    toggleTheme,
    isOffline,
    setIsOffline,
    auditorDisputeQueueCount,
  } = useUpasthitiStore();

  const t = translations[locale];

  const roles: { id: DemoRole; path: string; label: string; icon: React.ElementType; badge?: string }[] = [
    { id: 'teacher', path: '/demo/teacher', label: t.roles.teacher, icon: UserCheck },
    { id: 'student', path: '/demo/student', label: t.roles.student, icon: GraduationCap },
    { id: 'school', path: '/demo/school', label: t.roles.school, icon: School },
    { id: 'admin', path: '/demo/admin', label: t.roles.admin, icon: LayoutDashboard },
    {
      id: 'auditor',
      path: '/demo/auditor',
      label: t.roles.auditor,
      icon: Search,
      badge: auditorDisputeQueueCount > 0 ? `${auditorDisputeQueueCount} new` : undefined,
    },
    { id: 'parent', path: '/demo/parent', label: t.roles.parent, icon: Users },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] dark:bg-[#0A0E1A] text-stone-900 dark:text-stone-100 transition-colors font-sans">
      <OfflineBanner />

      {/* Demo Top Control Header */}
      <header className="border-b-2 border-stone-900 dark:border-stone-100 bg-white dark:bg-stone-900 px-4 py-3 sticky top-0 z-30 shadow-neo-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Brand & Exit Demo */}
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-stone-600 dark:text-stone-400 hover:text-amber-600 dark:hover:text-amber-400 p-1"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Overview</span>
            </Link>
            <div className="h-4 w-[2px] bg-stone-300 dark:bg-stone-700" />
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-amber-400 border border-stone-900 flex items-center justify-center font-black text-xs text-stone-950">
                उप
              </div>
              <span className="font-black text-sm tracking-tight hidden sm:inline">
                Upasthiti Sandbox Demo
              </span>
            </div>
          </div>

          {/* Right utility toggles: Offline simulator, Lang, Theme */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Offline Mode Toggle Button */}
            <button
              onClick={() => setIsOffline(!isOffline)}
              className={`px-2.5 py-1 text-xs font-mono font-bold border-2 border-stone-900 dark:border-stone-100 flex items-center gap-1.5 transition-all shadow-neo-sm ${
                isOffline
                  ? 'bg-red-500 text-white animate-pulse'
                  : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200'
              }`}
              title="Click to toggle simulated zero-internet offline mode"
            >
              {isOffline ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
              <span>{isOffline ? 'OFFLINE SIMULATED' : 'ONLINE'}</span>
            </button>

            {/* Language Switcher */}
            <div className="flex items-center border border-stone-800 dark:border-stone-200 bg-stone-50 dark:bg-stone-800 text-xs font-bold">
              {(['en', 'hi', 'or'] as Locale[]).map((l) => (
                <button
                  key={l}
                  onClick={() => setLocale(l)}
                  className={`px-1.5 py-1 ${
                    locale === l
                      ? 'bg-amber-400 text-stone-950 font-black'
                      : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                  }`}
                >
                  {l === 'en' ? 'EN' : l === 'hi' ? 'हिंदी' : 'ଓଡ଼ିଆ'}
                </button>
              ))}
            </div>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="w-7 h-7 flex items-center justify-center border border-stone-800 dark:border-stone-200 bg-stone-50 dark:bg-stone-800"
            >
              {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
            </button>
          </div>
        </div>

        {/* Global Role Switcher Navigation Bar */}
        <div className="max-w-7xl mx-auto mt-3 pt-2 border-t border-stone-200 dark:border-stone-800 overflow-x-auto">
          <div className="flex items-center gap-2 min-w-max pb-1">
            <span className="text-[11px] font-mono uppercase font-bold text-stone-500 mr-1">
              Select Role:
            </span>
            {roles.map((r) => {
              const Icon = r.icon;
              const isActive = pathname === r.path || (pathname === '/demo' && r.id === 'teacher');

              return (
                <Link
                  key={r.id}
                  href={r.path}
                  onClick={() => setRole(r.id)}
                  className={`px-3 py-1.5 text-xs font-bold border-2 border-stone-900 dark:border-stone-100 flex items-center gap-2 transition-all ${
                    isActive
                      ? 'bg-amber-400 text-stone-950 shadow-none translate-x-0.5 translate-y-0.5 font-black'
                      : 'bg-stone-50 dark:bg-stone-800/80 text-stone-700 dark:text-stone-300 shadow-neo-sm hover:bg-amber-100 dark:hover:bg-stone-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{r.label}</span>
                  {r.badge && (
                    <span className="px-1.5 py-0.2 bg-red-600 text-white text-[10px] font-mono font-bold rounded-sm animate-pulse">
                      {r.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
