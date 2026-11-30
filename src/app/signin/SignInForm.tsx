'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button, Card, FieldHint, Input, Label, Notice } from '@/components/ui';
import { api, ApiError } from '@/lib/client/api';

interface DemoAccount {
  email: string;
  label: string;
  who: string;
}

export function SignInForm({
  next,
  demo,
}: {
  next: string;
  demo: { accounts: DemoAccount[]; guardianLink: string } | null;
}) {
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);

  async function sendCode(address = email) {
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ devCode?: string }>('/api/auth/request-code', { body: { email: address } });
      setEmail(address);
      setDevCode(res.devCode ?? null);
      setCode(res.devCode ?? '');
      setStep('code');
      setTimeout(() => codeRef.current?.focus(), 0);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    setBusy(true);
    setError(null);
    try {
      await api('/api/auth/verify-code', { body: { email, code } });
      router.replace(next);
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong.');
      setBusy(false);
    }
  }

  return (
    <div className="grid items-start gap-8 md:grid-cols-[minmax(0,26rem)_1fr]">
      <Card className="p-6 sm:p-8">
        {step === 'email' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendCode();
            }}
            noValidate
          >
            <h1 className="text-xl font-semibold">Sign in</h1>
            <p className="mt-1 text-sm text-muted">Use your institution email. We&apos;ll send you a 6-digit code.</p>
            <div className="mt-6">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                className="mt-1.5"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-describedby={error ? 'signin-error' : undefined}
                aria-invalid={!!error}
              />
              {error && (
                <FieldHint id="signin-error" error>
                  {error}
                </FieldHint>
              )}
            </div>
            <Button type="submit" className="mt-5 w-full" loading={busy} disabled={!email.includes('@')}>
              Send code
            </Button>
          </form>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              verify();
            }}
            noValidate
          >
            <h1 className="text-xl font-semibold">Check your email</h1>
            <p className="mt-1 text-sm text-muted">
              If <span className="font-medium text-fg">{email}</span> has an account, a code is on its way. It expires in 10
              minutes.
            </p>
            {devCode && (
              <Notice tone="accent" className="mt-4" role="status">
                Demo mode: codes aren&apos;t emailed. Yours is <span className="tabular font-mono font-semibold">{devCode}</span>,
                already filled in below.
              </Notice>
            )}
            <div className="mt-5">
              <Label htmlFor="code">6-digit code</Label>
              <Input
                id="code"
                ref={codeRef}
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                className="tabular mt-1.5 font-mono text-lg tracking-[0.3em]"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                aria-describedby={error ? 'code-error' : undefined}
                aria-invalid={!!error}
              />
              {error && (
                <FieldHint id="code-error" error>
                  {error}
                </FieldHint>
              )}
            </div>
            <Button type="submit" className="mt-5 w-full" loading={busy} disabled={code.length !== 6}>
              Sign in
            </Button>
            <button
              type="button"
              className="mt-3 w-full rounded-md py-2 text-sm text-muted hover:text-fg"
              onClick={() => {
                setStep('email');
                setError(null);
                setDevCode(null);
              }}
            >
              Use a different email
            </button>
          </form>
        )}
      </Card>

      {demo && (
        <div className="max-w-md">
          <h2 className="font-semibold">Try it with a demo account</h2>
          <p className="mt-1 text-sm text-muted">
            Everyone here is fictional. To see a live check-in, sign in as the teacher on a laptop and as the student on your
            phone (or in a private window), then scan the code.
          </p>
          <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {demo.accounts.map((a) => (
              <li key={a.email}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => sendCode(a.email)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-subtle disabled:opacity-60"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{a.who}</span>
                    <span className="block truncate text-sm text-muted">{a.label}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-faint" aria-hidden="true" />
                </button>
              </li>
            ))}
            <li>
              <Link href={demo.guardianLink} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-subtle">
                <span>
                  <span className="block text-sm font-medium">A parent&apos;s monthly SMS link</span>
                  <span className="block text-sm text-muted">No sign-in needed</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-faint" aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
