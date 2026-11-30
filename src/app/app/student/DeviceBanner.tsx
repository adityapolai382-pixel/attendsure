'use client';

import { useEffect, useState } from 'react';
import { ButtonLink, Notice } from '@/components/ui';
import { api } from '@/lib/client/api';
import { getLocalDevice } from '@/lib/client/device';

/** Nudges the student to set up this phone before class, when there's time to sign in. */
export function DeviceBanner({ userId }: { userId: string; studentId: string }) {
  const [state, setState] = useState<'ok' | 'none' | 'other' | null>(null);

  useEffect(() => {
    (async () => {
      const [local, remote] = await Promise.all([
        getLocalDevice(userId).catch(() => null),
        api<{ active: { id: string } | null }>('/api/devices').catch(() => null),
      ]);
      if (!remote) return;
      if (remote.active && local?.deviceId === remote.active.id) setState('ok');
      else if (remote.active) setState('other');
      else setState('none');
    })();
  }, [userId]);

  if (!state || state === 'ok') return null;
  return (
    <Notice tone="accent" className="mb-6" title={state === 'none' ? 'Set up this phone for check-in' : 'Your check-ins are linked to another phone'}>
      <p>
        {state === 'none'
          ? 'It takes a few seconds and only needs doing once. Do it now, before class.'
          : 'To check in from this phone instead, ask to switch. Your head of department approves the change.'}
      </p>
      <ButtonLink href="/app/student/device" size="sm" className="mt-3">
        {state === 'none' ? 'Set up this phone' : 'Switch to this phone'}
      </ButtonLink>
    </Notice>
  );
}
