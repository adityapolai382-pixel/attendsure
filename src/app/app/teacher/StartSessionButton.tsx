'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui';
import { api, ApiError } from '@/lib/client/api';

export function StartSessionButton({ classId, label }: { classId: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        size="sm"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const { id } = await api<{ id: string }>('/api/sessions', { body: { classId } });
            router.push(`/app/teacher/session/${id}`);
          } catch (e) {
            setError(e instanceof ApiError ? e.message : 'Could not start the class.');
            setBusy(false);
          }
        }}
      >
        {label}
      </Button>
      {error && (
        <p className="text-sm text-bad" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
