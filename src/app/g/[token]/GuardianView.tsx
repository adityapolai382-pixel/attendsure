'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { Button, Card, Logo, Textarea } from '@/components/ui';
import { api, ApiError } from '@/lib/client/api';
import { LANGS, T, type Lang } from '@/lib/i18n/guardian';
import { cn } from '@/lib/utils';

interface Data {
  guardian: string;
  child: string;
  school: string;
  month: string;
  present: number;
  days: number;
  meals: number;
  status: 'pending' | 'confirmed' | 'disputed';
}

type Reason = 'absent_marked_present' | 'meals_not_received' | 'other';

export function GuardianView({ token, data, repeatable }: { token: string; data: Data | null; repeatable: boolean }) {
  const [lang, setLang] = useState<Lang>('en');
  const [step, setStep] = useState<'ask' | 'dispute' | 'done'>(data?.status === 'pending' || repeatable ? 'ask' : 'done');
  const [reason, setReason] = useState<Reason | null>(null);
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const t = T[lang];

  useEffect(() => {
    const saved = localStorage.getItem('upasthiti:lang') as Lang | null;
    if (saved && saved in T) setLang(saved);
    else if (navigator.language.startsWith('hi')) setLang('hi');
    else if (navigator.language.startsWith('or')) setLang('or');
  }, []);

  function pick(l: Lang) {
    setLang(l);
    localStorage.setItem('upasthiti:lang', l);
  }

  async function respond(body: { action: 'confirm' } | { action: 'dispute'; reason: Reason; details?: string }) {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ reference: string | null }>(`/api/guardian/${token}`, { body });
      setDone(r.reference ? t.sent(r.reference) : t.thanks);
      setStep('done');
    } catch (e) {
      setError(e instanceof ApiError && e.code === 'already_answered' ? t.already : t.error);
    } finally {
      setBusy(false);
    }
  }

  const locale = LANGS.find((l) => l.id === lang)!.locale;
  const [y, m] = (data?.month ?? '2026-01').split('-').map(Number);
  const monthName = new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });

  return (
    <div lang={lang} className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-5 text-[1.0625rem]">
      <header className="flex items-center justify-between">
        <Logo />
        <div role="group" aria-label="Language" className="flex rounded-lg border border-line bg-surface p-0.5 text-sm">
          {LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={lang === l.id}
              onClick={() => pick(l.id)}
              className={cn('rounded-md px-2.5 py-1', lang === l.id ? 'bg-fg text-canvas' : 'text-muted hover:text-fg')}
            >
              {l.label}
            </button>
          ))}
        </div>
      </header>

      <main id="main" className="mt-8 flex-1">
        {!data ? (
          <Card className="p-6">
            <p>{t.expired}</p>
          </Card>
        ) : (
          <>
            <p className="text-muted">{data.school}</p>
            <h1 className="mt-1 text-2xl font-semibold">{t.greeting(data.guardian)}</h1>
            <p className="mt-3 leading-relaxed">
              {t.summary({ child: data.child, month: monthName, present: data.present, days: data.days, meals: data.meals })}
            </p>

            <dl className="mt-6 grid grid-cols-3 overflow-hidden rounded-xl border border-line bg-surface text-center">
              <div className="px-2 py-4">
                <dd className="tabular text-3xl font-semibold">{data.present}</dd>
                <dt className="mt-1 text-sm text-muted">{t.daysPresent}</dt>
              </div>
              <div className="border-x border-line px-2 py-4">
                <dd className="tabular text-3xl font-semibold">{data.days}</dd>
                <dt className="mt-1 text-sm text-muted">{t.schoolDays}</dt>
              </div>
              <div className="px-2 py-4">
                <dd className="tabular text-3xl font-semibold">{data.meals}</dd>
                <dt className="mt-1 text-sm text-muted">{t.meals}</dt>
              </div>
            </dl>

            {step === 'done' ? (
              <Card className="mt-8 flex items-start gap-3 p-5" role="status">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-ok" aria-hidden="true" />
                <p>{done ?? t.already}</p>
              </Card>
            ) : step === 'ask' ? (
              <div className="mt-8">
                <h2 className="text-xl font-semibold">{t.question}</h2>
                <div className="mt-4 grid gap-3">
                  <Button size="lg" className="h-14 text-[1.0625rem]" loading={busy} onClick={() => respond({ action: 'confirm' })}>
                    {t.yes}
                  </Button>
                  <Button size="lg" variant="secondary" className="h-14 text-[1.0625rem]" disabled={busy} onClick={() => setStep('dispute')}>
                    {t.no}
                  </Button>
                </div>
              </div>
            ) : (
              <form
                className="mt-8"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (reason) respond({ action: 'dispute', reason, details: details.trim() || undefined });
                }}
              >
                <fieldset>
                  <legend className="text-xl font-semibold">{t.whatWrong}</legend>
                  <div className="mt-4 grid gap-2">
                    {(Object.keys(t.reasons) as Reason[]).map((r) => (
                      <label
                        key={r}
                        className={cn(
                          'flex cursor-pointer items-start gap-3 rounded-xl border bg-surface px-4 py-3.5',
                          reason === r ? 'border-accent ring-2 ring-accent/20' : 'border-line',
                        )}
                      >
                        <input
                          type="radio"
                          name="reason"
                          value={r}
                          checked={reason === r}
                          onChange={() => setReason(r)}
                          className="mt-1 size-4 accent-[rgb(var(--accent))]"
                        />
                        <span>{t.reasons[r]}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label htmlFor="details" className="mt-5 block font-medium">
                  {t.details}
                </label>
                <Textarea id="details" className="mt-1.5" value={details} onChange={(e) => setDetails(e.target.value)} maxLength={500} />
                <p className="mt-3 text-sm text-muted">{t.privacy}</p>
                <div className="mt-5 grid gap-3">
                  <Button size="lg" type="submit" className="h-14 text-[1.0625rem]" loading={busy} disabled={!reason}>
                    <Send className="size-4" aria-hidden="true" /> {t.send}
                  </Button>
                  <Button size="lg" variant="ghost" type="button" onClick={() => setStep('ask')} disabled={busy}>
                    {t.back}
                  </Button>
                </div>
              </form>
            )}
            {error && (
              <p className="mt-4 text-bad" role="alert">
                {error}
              </p>
            )}
          </>
        )}
      </main>
    </div>
  );
}
