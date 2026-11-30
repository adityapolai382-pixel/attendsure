'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { Badge, Button, Card, CardHeader } from '@/components/ui';
import { api, ApiError } from '@/lib/client/api';

export interface CheckItem {
  studentId: string;
  name: string;
  rollNo: string;
  reason: 'sample' | 'deferred' | 'late';
  result: 'present' | 'absent' | null;
}

const REASON: Record<CheckItem['reason'], string> = {
  sample: 'Drawn at random',
  deferred: 'Checked in offline',
  late: 'Synced after close',
};

export function SpotCheckPanel({ sessionId, items }: { sessionId: string; items: CheckItem[] }) {
  const router = useRouter();
  const [results, setResults] = useState<Record<string, 'present' | 'absent'>>(
    Object.fromEntries(items.filter((i) => i.result).map((i) => [i.studentId, i.result!])),
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pending = items.filter((i) => !results[i.studentId]).length;

  async function record(studentId: string, result: 'present' | 'absent') {
    setBusy(studentId);
    setError(null);
    try {
      await api(`/api/sessions/${sessionId}/spot-checks`, { body: { studentId, result } });
      setResults((r) => ({ ...r, [studentId]: result }));
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not save.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card>
      <CardHeader
        title="Roll call"
        description={
          pending
            ? `Call out these ${items.length === 1 ? 'name' : `${items.length} names`}. Mark each one as they answer.`
            : 'All checks recorded.'
        }
        action={pending ? <Badge tone="accent">{pending} to go</Badge> : <Badge tone="ok">Done</Badge>}
      />
      {error && (
        <p className="px-5 pt-3 text-sm text-bad" role="alert">
          {error}
        </p>
      )}
      <ul className="divide-y divide-line">
        {items.map((i) => {
          const r = results[i.studentId];
          return (
            <li key={i.studentId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
              <div className="min-w-0">
                <p className="font-medium">{i.name}</p>
                <p className="text-sm text-muted">
                  {i.rollNo} · {REASON[i.reason]}
                </p>
              </div>
              {r ? (
                r === 'present' ? (
                  <Badge tone="ok">
                    <Check className="size-3" aria-hidden="true" /> In the room
                  </Badge>
                ) : (
                  <Badge tone="bad">
                    <X className="size-3" aria-hidden="true" /> Not in the room
                  </Badge>
                )
              ) : (
                <div className="flex gap-2" role="group" aria-label={`Result for ${i.name}`}>
                  <Button size="sm" variant="secondary" loading={busy === i.studentId} onClick={() => record(i.studentId, 'present')}>
                    Here
                  </Button>
                  <Button size="sm" variant="danger" disabled={busy === i.studentId} onClick={() => record(i.studentId, 'absent')}>
                    Not here
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="border-t border-line px-5 py-3 text-xs text-faint">
        Names are drawn from the sealed register with a value the server committed to before class started, so nobody can
        pick or avoid them. Offline check-ins are always included.
      </p>
    </Card>
  );
}
