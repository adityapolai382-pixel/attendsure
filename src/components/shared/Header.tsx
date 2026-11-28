'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck, Moon, Sun, Menu, X, ArrowRight, Languages } from 'lucide-react';
import { useUpasthitiStore, Locale } from '@/lib/store';
import { translations } from '@/lib/i18n';

export function Header() {
  const pathname = usePathname();
  const { locale, setLocale, theme, toggleTheme } = useUpasthitiStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const t = translations[locale];

  const navLinks = [
    { label: t.nav.howItWorks, href: '#how-it-works' },
    { label: t.nav.threatModel, href: '#threat-model' },
    { label: t.nav.calculator, href: '#calculator' },
    { label: 'Middlemen', href: '#middlemen' },
    { label: 'Modes', href: '#modes' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 dark:bg-[#0A0E1A]/95 backdrop-blur-md border-b-neo border-stone-900 dark:border-stone-100 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 sm:w-11 sm:h-11 bg-amber-400 dark:bg-amber-500 rounded-none border-2 border-stone-900 dark:border-stone-100 flex items-center justify-center shadow-neo-sm group-hover:translate-x-0.5 group-hover:translate-y-0.5 transition-transform">
            <ShieldCheck className="w-6 h-6 text-stone-900" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl sm:text-2xl tracking-tight text-stone-900 dark:text-stone-100">
                {t.appTitle}
              </span>
              <span className="neo-stamp bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] hidden sm:inline-block">
                VERIFIED
              </span>
            </div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-stone-500 dark:text-stone-400 hidden sm:block">
              Proof-of-Presence Protocol
            </p>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-bold text-stone-800 dark:text-stone-200">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors py-1"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right Actions: Lang, Theme, Demo CTA */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Language Switcher */}
          <div className="flex items-center border-2 border-stone-900 dark:border-stone-100 bg-white dark:bg-stone-900 shadow-neo-sm text-xs font-bold rounded-none overflow-hidden">
            {(['en', 'hi', 'or'] as Locale[]).map((l) => (
              <button
                key={l}
                onClick={() => setLocale(l)}
                className={`px-2 py-1.5 transition-colors uppercase ${
                  locale === l
                    ? 'bg-amber-400 text-stone-950'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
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
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center border-2 border-stone-900 dark:border-stone-100 bg-white dark:bg-stone-900 shadow-neo-sm hover:translate-x-0.5 hover:translate-y-0.5 active:shadow-none transition-all"
          >
            {theme === 'light' ? (
              <Moon className="w-4 h-4 text-stone-900" />
            ) : (
              <Sun className="w-4 h-4 text-amber-400" />
            )}
          </button>

          {/* Demo CTA */}
          <Link
            href="/demo"
            className="neo-btn bg-amber-400 hover:bg-amber-300 text-stone-950 px-3 sm:px-5 py-2 text-xs sm:text-sm font-black gap-1.5"
          >
            <span>{t.nav.demo}</span>
            <ArrowRight className="w-4 h-4 hidden sm:inline" />
          </Link>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 border-2 border-stone-900 dark:border-stone-100 bg-white dark:bg-stone-900 shadow-neo-sm"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t-2 border-stone-900 dark:border-stone-100 bg-[#FAF7F2] dark:bg-[#0A0E1A] p-4 flex flex-col gap-3 font-bold">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 px-3 border border-stone-800 dark:border-stone-200 bg-white dark:bg-stone-900 shadow-neo-sm hover:bg-amber-100 dark:hover:bg-amber-950 transition-colors"
            >
              {link.label}
            </a>
          ))}
          <Link
            href="/demo"
            onClick={() => setMobileMenuOpen(false)}
            className="neo-btn bg-amber-400 text-stone-950 py-2.5 text-center justify-center font-black"
          >
            Launch Interactive Demo →
          </Link>
        </div>
      )}
    </header>
  );
}
