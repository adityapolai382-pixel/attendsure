'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, Input } from '@/components/ui';
import { api, ApiError } from '@/lib/client/api';

export function RunChecks() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-2">
      {msg && <span className="text-xs text-muted" role="status">{msg}</span>}
      <Button
        size="sm"
        variant="secondary"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          const r = await api<{ classesChecked: number }>('/api/auditor/anomalies', { method: 'POST' }).catch(() => null);
          setMsg(r ? `${r.classesChecked} classes checked` : 'Failed');
          setBusy(false);
          router.refresh();
        }}
      >
        Run now
      </Button>
    </div>
  );
}

export function DrawInspections() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      size="sm"
      variant="secondary"
      loading={busy}
      onClick={async () => {
        setBusy(true);
        await api('/api/auditor/inspections', { method: 'POST' }).catch(() => null);
        setBusy(false);
        router.refresh();
      }}
    >
      Draw 3
    </Button>
  );
}

export function DisputeActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [resolving, setResolving] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(body: { status: 'investigating' | 'resolved'; resolution?: string }) {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/auditor/disputes/${id}`, { body });
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong.');
      setBusy(false);
    }
  }

  return (
    <div className="mt-3">
      {resolving ? (
        <div className="space-y-2">
          <Input
            className="h-9 text-sm"
            placeholder="What did you find?"
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Finding"
            autoFocus
          />
          <div className="flex gap-2">
            <Button size="sm" loading={busy} disabled={text.trim().length < 5} onClick={() => send({ status: 'resolved', resolution: text })}>
              Close complaint
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setResolving(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          {status === 'open' && (
            <Button size="sm" variant="secondary" loading={busy} onClick={() => send({ status: 'investigating' })}>
              Start investigating
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => setResolving(true)}>
            Close with a finding
          </Button>
        </div>
      )}
      {error && (
        <p className="mt-1.5 text-sm text-bad" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
