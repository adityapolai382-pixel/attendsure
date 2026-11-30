'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, CloudOff, XCircle } from 'lucide-react';
import { ButtonLink, Card, Details, Spinner } from '@/components/ui';
import { ApiError } from '@/lib/client/api';
import { enqueue, getLocalDevice, sendClaim, signClaimHere } from '@/lib/client/device';
import { fmtTime } from '@/lib/utils';

type Result =
  | { kind: 'working' }
  | { kind: 'ok'; classCode?: string; classTitle?: string; at: string; signature: string }
  | { kind: 'already' }
  | { kind: 'queued'; reason: 'offline' | 'signed_out' }
  | { kind: 'setup' }
  | { kind: 'signin' }
  | { kind: 'not_student' }
  | { kind: 'error'; code: string; message: string };

interface Props {
  sessionId: string;
  slot: number;
  token: string;
  user: { id: string; role: string; studentId: string | null; name: string } | null;
}

export function CheckInFlow({ sessionId, slot, token, user }: Props) {
  const [result, setResult] = useState<Result>({ kind: 'working' });
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    (async () => {
      if (!Number.isSafeInteger(slot) || !/^[A-Za-z0-9_-]{11}$/.test(token)) {
        return setResult({ kind: 'error', code: 'invalid_code', message: "This link isn't a complete check-in code. Scan the screen again." });
      }
      if (user && user.role !== 'student') return setResult({ kind: 'not_student' });
      if (!user) return setResult({ kind: 'signin' });

      const device = await getLocalDevice(user.id).catch(() => null);
      if (!device) return setResult({ kind: 'setup' });

      const { fields, signature } = await signClaimHere(device, sessionId, slot, token);
      try {
        const r = await sendClaim(fields, signature, false);
        setResult({ kind: 'ok', classCode: r.classCode, classTitle: r.classTitle, at: r.at, signature });
      } catch (e) {
        if (e instanceof ApiError && e.status === 0) {
          await enqueue(user.id, fields, signature);
          return setResult({ kind: 'queued', reason: 'offline' });
        }
        if (e instanceof ApiError && e.status === 401) {
          await enqueue(user.id, fields, signature);
          return setResult({ kind: 'queued', reason: 'signed_out' });
        }
        if (e instanceof ApiError && e.code === 'already_checked_in') return setResult({ kind: 'already' });
        setResult({ kind: 'error', code: e instanceof ApiError ? e.code : 'error', message: e instanceof Error ? e.message : 'Something went wrong.' });
      }
    })();
  }, [sessionId, slot, token, user]);

  switch (result.kind) {
    case 'working':
      return (
        <Card className="flex items-center gap-3 p-6" role="status">
          <Spinner className="size-5 text-muted" />
          <p>Checking you in…</p>
        </Card>
      );
    case 'ok':
      return (
        <Card className="p-6" role="status">
          <CheckCircle2 className="size-10 text-ok" aria-hidden="true" />
          <h1 className="mt-4 text-2xl font-semibold">You&apos;re checked in</h1>
          <p className="mt-1 text-muted">
            {result.classCode} · {result.classTitle} · {fmtTime(result.at)}
          </p>
          <p className="mt-4 text-sm text-muted">
            A few names are called at random after check-in closes. Stay until your teacher finishes.
          </p>
          <Details summary="Receipt" className="mt-5">
            <p className="text-xs text-faint">Signed on this phone (ECDSA P-256)</p>
            <p className="hash mt-1">{result.signature}</p>
          </Details>
          <ButtonLink href="/app/student" variant="secondary" className="mt-6 w-full">
            See my attendance
          </ButtonLink>
        </Card>
      );
    case 'already':
      return (
        <Card className="p-6" role="status">
          <CheckCircle2 className="size-10 text-ok" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-semibold">You&apos;re already checked in</h1>
          <p className="mt-1 text-muted">Nothing more to do for this class.</p>
          <ButtonLink href="/app/student" variant="secondary" className="mt-6 w-full">
            See my attendance
          </ButtonLink>
        </Card>
      );
    case 'queued':
      return (
        <Card className="p-6" role="status">
          <CloudOff className="size-10 text-warn" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-semibold">Check-in saved on this phone</h1>
          <p className="mt-1 text-muted">
            {result.reason === 'offline'
              ? "You're offline. It's signed and stored here, and will be sent as soon as you're back online."
              : "You're signed out. It's signed and stored here; sign in and it will be sent."}{' '}
            Because it arrives late, your teacher will ask you to confirm you were there.
          </p>
          {result.reason === 'signed_out' && (
            <ButtonLink href="/signin?next=/app/student" className="mt-6 w-full">
              Sign in
            </ButtonLink>
          )}
        </Card>
      );
    case 'setup':
      return (
        <Card className="p-6">
          <h1 className="text-xl font-semibold">Set up this phone first</h1>
          <p className="mt-1 text-muted">
            Your check-ins are signed by a key on your phone, and this phone doesn&apos;t have one yet. It takes a few
            seconds. Then scan the code again.
          </p>
          <ButtonLink href="/app/student/device" className="mt-6 w-full">
            Set up this phone
          </ButtonLink>
        </Card>
      );
    case 'signin':
      return (
        <Card className="p-6">
          <h1 className="text-xl font-semibold">Sign in on this phone first</h1>
          <p className="mt-1 text-muted">
            Sign in once and set up this phone. After that, checking in is a single scan. This code will have expired by
            then, so scan the screen again.
          </p>
          <ButtonLink href="/signin?next=/app/student/device" className="mt-6 w-full">
            Sign in
          </ButtonLink>
        </Card>
      );
    case 'not_student':
      return (
        <Card className="p-6">
          <h1 className="text-xl font-semibold">This is a student check-in code</h1>
          <p className="mt-1 text-muted">
            You&apos;re signed in as {user?.name}. Students scan this code with their own phones.
          </p>
          <ButtonLink href="/app" variant="secondary" className="mt-6 w-full">
            Back to Upasthiti
          </ButtonLink>
        </Card>
      );
    case 'error':
      return (
        <Card className="p-6" role="alert">
          <XCircle className="size-10 text-bad" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-semibold">
            {result.code === 'code_expired' ? 'That code has expired' : "Couldn't check you in"}
          </h1>
          <p className="mt-1 text-muted">{result.message}</p>
          {result.code === 'device_not_registered' || result.code === 'bad_signature' ? (
            <ButtonLink href="/app/student/device" className="mt-6 w-full">
              Check this phone
            </ButtonLink>
          ) : (
            <ButtonLink href="/app/student/scan" className="mt-6 w-full">
              Scan again
            </ButtonLink>
          )}
        </Card>
      );
  }
}
