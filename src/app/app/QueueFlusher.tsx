'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { flushQueue, rememberUser } from '@/lib/client/device';

/** Sends check-ins that were signed offline, on load and whenever the connection returns. */
export function QueueFlusher({ userId }: { userId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    rememberUser(userId).catch(() => {});
    const run = async () => {
      const { sent, dropped } = await flushQueue(userId).catch(() => ({ sent: 0, dropped: [] as string[] }));
      if (!alive) return;
      if (sent) {
        setMessage(sent === 1 ? 'Your offline check-in was sent.' : `${sent} offline check-ins were sent.`);
        router.refresh();
      } else if (dropped.length) {
        setMessage(`An offline check-in couldn't be accepted: ${dropped[0]}`);
      }
    };
    run();
    window.addEventListener('online', run);
    return () => {
      alive = false;
      window.removeEventListener('online', run);
    };
  }, [userId, router]);

  if (!message) return null;
  return (
    <div role="status" className="fixed inset-x-4 bottom-20 z-40 mx-auto max-w-sm animate-fade-in rounded-xl border border-line bg-surface px-4 py-3 text-sm shadow-pop sm:bottom-6">
      <div className="flex items-start justify-between gap-3">
        <span>{message}</span>
        <button type="button" className="text-muted hover:text-fg" onClick={() => setMessage(null)} aria-label="Dismiss">
          ×
        </button>
      </div>
    </div>
  );
}
