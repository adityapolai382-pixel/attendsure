'use client';

import React, { useEffect, useState } from 'react';
import { WifiOff, CheckCircle2 } from 'lucide-react';
import { useUpasthitiStore } from '@/lib/store';
import { translations } from '@/lib/i18n';

export function OfflineBanner() {
  const { isOffline, setIsOffline, locale } = useUpasthitiStore();
  const [browserOffline, setBrowserOffline] = useState(false);
  const t = translations[locale].offline;

  useEffect(() => {
    const handleOnline = () => setBrowserOffline(false);
    const handleOffline = () => setBrowserOffline(true);

    if (typeof window !== 'undefined') {
      setBrowserOffline(!navigator.onLine);
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const effectivelyOffline = isOffline || browserOffline;

  if (!effectivelyOffline) return null;

  return (
    <div className="bg-amber-500 text-stone-950 font-bold px-4 py-2 border-b-2 border-black flex items-center justify-between text-xs sm:text-sm sticky top-0 z-50 shadow-sm">
      <div className="flex items-center gap-2 max-w-5xl mx-auto w-full">
        <WifiOff className="w-4 h-4 shrink-0 animate-pulse text-stone-950" />
        <span className="flex-1">{t.banner}</span>
        <button
          onClick={() => setIsOffline(false)}
          className="underline text-xs hover:text-stone-800 ml-2"
        >
          Simulate Online
        </button>
      </div>
    </div>
  );
}
