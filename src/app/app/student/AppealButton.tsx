'use client';

import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { Button, Label, Textarea } from '@/components/ui';
import { api, ApiError } from '@/lib/client/api';

export function AppealButton({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  if (!open) {
    return (
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
        Appeal
      </Button>
    );
  }
  return (
    <form
      className="basis-full rounded-lg border border-line bg-subtle/60 p-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          await api('/api/appeals', { body: { sessionId, reason } });
          router.refresh();
        } catch (err) {
          setError(err instanceof ApiError ? err.message : 'Could not send the appeal.');
          setBusy(false);
        }
      }}
    >
      <Label htmlFor={id}>What happened?</Label>
      <Textarea
        id={id}
        className="mt-1.5 bg-surface"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="e.g. My phone battery died before class, but I was there. Dr. Jena saw me."
        maxLength={500}
        autoFocus
      />
      {error && (
        <p className="mt-1.5 text-sm text-bad" role="alert">
          {error}
        </p>
      )}
      <div className="mt-2 flex gap-2">
        <Button size="sm" type="submit" loading={busy} disabled={reason.trim().length < 10}>
          Send appeal
        </Button>
        <Button size="sm" variant="ghost" type="button" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
