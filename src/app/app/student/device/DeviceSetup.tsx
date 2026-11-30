'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Smartphone } from 'lucide-react';
import { Badge, Button, Card, FieldHint, Input, Label, Notice, Spinner } from '@/components/ui';
import { api, ApiError } from '@/lib/client/api';
import { getLocalDevice, setUpThisPhone, type DeviceRecord } from '@/lib/client/device';
import { fmtDate } from '@/lib/utils';

interface Remote {
  active: { id: string; label: string; createdAt: string } | null;
  pending: { id: string; deviceId: string; createdAt: string } | null;
}

export function DeviceSetup({ userId, studentId, demo }: { userId: string; studentId: string; demo: boolean }) {
  const router = useRouter();
  const [local, setLocal] = useState<DeviceRecord | null | undefined>(undefined);
  const [remote, setRemote] = useState<Remote | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);

  const load = useCallback(async () => {
    setSupported(!!(window.crypto?.subtle && window.indexedDB));
    const [l, r] = await Promise.all([getLocalDevice(userId).catch(() => null), api<Remote>('/api/devices').catch(() => null)]);
    setLocal(l);
    setRemote(r);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  async function setUp(withReason?: string) {
    setBusy(true);
    setError(null);
    try {
      await setUpThisPhone({ userId, studentId, reason: withReason });
      await load();
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not set up this phone.');
    } finally {
      setBusy(false);
    }
  }

  if (local === undefined || !remote) {
    return (
      <Card className="flex items-center gap-3 p-6 text-sm text-muted">
        <Spinner className="size-4" /> Checking this phone…
      </Card>
    );
  }

  if (!supported) {
    return (
      <Notice tone="bad" title="This browser can't hold a check-in key">
        Open Upasthiti in an up-to-date Chrome, Edge, Firefox or Safari.
      </Notice>
    );
  }

  const isThis = remote.active && local?.deviceId === remote.active.id;
  const waiting = remote.pending && local?.deviceId === remote.pending.deviceId;

  return (
    <div className="max-w-xl space-y-6">
      {isThis ? (
        <Card className="p-6">
          <div className="flex items-start gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ok-soft text-ok">
              <CheckCircle2 className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-semibold">This phone is your check-in device</h2>
              <p className="mt-1 text-sm text-muted">
                {remote.active!.label} · set up {fmtDate(remote.active!.createdAt, { year: 'numeric' })}
              </p>
              <p className="mt-3 text-sm text-muted">
                You can check in even without signal: the check-in is signed here and sent when you&apos;re back online.
              </p>
            </div>
          </div>
        </Card>
      ) : waiting ? (
        <Card className="p-6">
          <Badge tone="accent">Waiting for approval</Badge>
          <h2 className="mt-3 font-semibold">Your request to switch phones has been sent</h2>
          <p className="mt-1 text-sm text-muted">
            Your head of department will approve it. Until then, check in from your old phone.
          </p>
        </Card>
      ) : !remote.active ? (
        <Card className="p-6">
          <div className="flex items-start gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-subtle text-muted">
              <Smartphone className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-semibold">Set up this phone</h2>
              <p className="mt-1 text-sm text-muted">
                This creates a signing key that stays on this phone. It can&apos;t be copied, so nobody else can check in as
                you from their phone.
              </p>
              {error && <FieldHint error>{error}</FieldHint>}
              <Button className="mt-4" onClick={() => setUp()} loading={busy}>
                Set up this phone
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <Card className="p-6">
          <h2 className="font-semibold">Your check-ins are linked to another phone</h2>
          <p className="mt-1 text-sm text-muted">
            {remote.active.label}, set up {fmtDate(remote.active.createdAt, { year: 'numeric' })}. To use this phone instead, tell
            us why. {demo ? 'In the demo, the change is approved straight away.' : 'Your head of department approves the change.'}
          </p>
          <form
            className="mt-4"
            onSubmit={(e) => {
              e.preventDefault();
              setUp(reason);
            }}
          >
            <Label htmlFor="reason">Reason</Label>
            <Input
              id="reason"
              className="mt-1.5"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. New phone, old one broke"
              maxLength={300}
            />
            {error && <FieldHint error>{error}</FieldHint>}
            <Button className="mt-4" type="submit" loading={busy} disabled={reason.trim().length < 5}>
              Ask to switch to this phone
            </Button>
          </form>
        </Card>
      )}

      <Card className="p-6 text-sm text-muted">
        <h2 className="font-semibold text-fg">Why one phone?</h2>
        <p className="mt-1">
          If anyone could add a phone to your account, a friend could check in for you from theirs. Tying check-ins to one
          phone, and making switches go through someone else, closes that gap. Random roll calls in class cover the rest.
        </p>
      </Card>
    </div>
  );
}
