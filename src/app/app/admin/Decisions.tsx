'use client';

import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { Button, Input, Label } from '@/components/ui';
import { api, ApiError } from '@/lib/client/api';

function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = async (key: string, path: string, body: unknown) => {
    setBusy(key);
    setError(null);
    try {
      await api(path, { body });
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong.');
      setBusy(null);
    }
  };
  return { busy, error, run };
}

export function AppealDecision({ id }: { id: string }) {
  const { busy, error, run } = useAction();
  const [note, setNote] = useState('');
  const fieldId = useId();
  return (
    <div className="mt-3">
      <Label htmlFor={fieldId} className="sr-only">
        Note for the record
      </Label>
      <Input
        id={fieldId}
        className="h-9 text-sm"
        placeholder="Note for the record (required to accept)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={300}
      />
      {error && (
        <p className="mt-1.5 text-sm text-bad" role="alert">
          {error}
        </p>
      )}
      <div className="mt-2 flex gap-2">
        <Button
          size="sm"
          loading={busy === 'accept'}
          disabled={!!busy || note.trim().length < 5}
          onClick={() => run('accept', `/api/admin/appeals/${id}`, { accept: true, note })}
        >
          Accept and correct
        </Button>
        <Button
          size="sm"
          variant="secondary"
          loading={busy === 'reject'}
          disabled={!!busy}
          onClick={() => run('reject', `/api/admin/appeals/${id}`, { accept: false, note })}
        >
          Reject
        </Button>
      </div>
    </div>
  );
}

export function DeviceDecision({ id }: { id: string }) {
  const { busy, error, run } = useAction();
  return (
    <div className="mt-3">
      {error && (
        <p className="mb-1.5 text-sm text-bad" role="alert">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button size="sm" loading={busy === 'yes'} disabled={!!busy} onClick={() => run('yes', `/api/admin/device-requests/${id}`, { approve: true })}>
          Approve
        </Button>
        <Button size="sm" variant="secondary" loading={busy === 'no'} disabled={!!busy} onClick={() => run('no', `/api/admin/device-requests/${id}`, { approve: false })}>
          Deny
        </Button>
      </div>
    </div>
  );
}
