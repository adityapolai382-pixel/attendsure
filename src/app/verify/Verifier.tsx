'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, FileJson, Minus, RotateCcw, X } from 'lucide-react';
import { Badge, Button, Card, CardHeader, Details, Notice, Spinner } from '@/components/ui';
import { api, ApiError } from '@/lib/client/api';
import { verifyExport, type SessionExport, type VerifyReport } from '@/lib/protocol';
import { cn, fmtDateTime } from '@/lib/utils';

export function Verifier({ sessionId, signedIn }: { sessionId: string | null; signedIn: boolean }) {
  const [original, setOriginal] = useState<SessionExport | null>(null);
  const [log, setLog] = useState<SessionExport | null>(null);
  const [report, setReport] = useState<VerifyReport | null>(null);
  const [ms, setMs] = useState(0);
  const [tampered, setTampered] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (l: SessionExport) => {
    const t = performance.now();
    const r = await verifyExport(l);
    setMs(performance.now() - t);
    setReport(r);
  }, []);

  const load = useCallback(
    async (l: SessionExport) => {
      if (l?.format !== 'upasthiti-session-log/v1' || !Array.isArray(l.events)) {
        setError("This file isn't an Upasthiti class log.");
        return;
      }
      setError(null);
      setOriginal(l);
      setLog(l);
      setTampered(null);
      await run(l);
    },
    [run],
  );

  useEffect(() => {
    if (!sessionId || !signedIn) return;
    setLoading(true);
    api<SessionExport>(`/api/sessions/${sessionId}/export`)
      .then(load)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load that log.'))
      .finally(() => setLoading(false));
  }, [sessionId, signedIn, load]);

  async function tamper() {
    if (!original) return;
    const copy: SessionExport = structuredClone(original);
    const claims = copy.events.filter((e) => e.type === 'claim' || e.type === 'register');
    const target = claims[Math.floor(claims.length / 2)];
    if (!target) return;
    if (target.type === 'claim') {
      const absentee = Object.keys(copy.roster).find((id) => !copy.events.some((e) => e.type === 'claim' && e.subjectId === id));
      target.subjectId = absentee ?? 'someone_else';
      setTampered(`Entry #${target.seq} was edited to mark ${absentee ? copy.roster[absentee].name : 'another student'} present instead.`);
    } else {
      target.payload = { ...target.payload, meals: Number(target.payload.meals) + 5 };
      setTampered(`Entry #${target.seq} was edited to claim 5 more mid-day meals.`);
    }
    setLog(copy);
    await run(copy);
  }

  async function reset() {
    if (!original) return;
    setLog(original);
    setTampered(null);
    await run(original);
  }

  return (
    <div className="mt-8 space-y-6">
      {!log && (
        <Card className="p-6">
          {loading ? (
            <p className="flex items-center gap-2 text-muted">
              <Spinner className="size-4" /> Loading the log…
            </p>
          ) : (
            <label className="flex cursor-pointer flex-col items-center gap-3 rounded-lg border border-dashed border-line-strong px-6 py-10 text-center hover:bg-subtle">
              <FileJson className="size-7 text-muted" aria-hidden="true" />
              <span className="font-medium">Choose a downloaded log (.json)</span>
              <span className="text-sm text-muted">Teachers, heads of department and auditors can download one from any sealed class.</span>
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    await load(JSON.parse(await f.text()));
                  } catch {
                    setError("Couldn't read that file as JSON.");
                  }
                }}
              />
            </label>
          )}
        </Card>
      )}

      {error && (
        <Notice tone="bad" role="alert">
          {error}
        </Notice>
      )}

      {log && report && (
        <>
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-sm text-muted">{log.session.institution}</p>
                <h2 className="text-lg font-semibold">
                  {log.session.classCode} · {log.session.classTitle}
                </h2>
                <p className="text-sm text-muted">
                  {log.events[0] ? fmtDateTime(log.events[0].at) : ''} · {report.events} entries
                </p>
              </div>
              {report.valid ? (
                <Badge tone="ok" className="px-2.5 py-1 text-sm">
                  <Check className="size-4" aria-hidden="true" /> Intact
                </Badge>
              ) : (
                <Badge tone="bad" className="px-2.5 py-1 text-sm">
                  <X className="size-4" aria-hidden="true" /> Altered
                </Badge>
              )}
            </div>
            <ul className="divide-y divide-line border-t border-line" aria-live="polite">
              {report.checks.map((c) => (
                <li key={c.id} className="flex items-start gap-3 px-5 py-3">
                  <span
                    className={cn(
                      'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full',
                      c.ok === true ? 'bg-ok-soft text-ok' : c.ok === false ? 'bg-bad-soft text-bad' : 'bg-subtle text-faint',
                    )}
                    aria-label={c.ok === true ? 'Passed' : c.ok === false ? 'Failed' : 'Not applicable'}
                  >
                    {c.ok === true ? <Check className="size-3.5" /> : c.ok === false ? <X className="size-3.5" /> : <Minus className="size-3.5" />}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{c.label}</p>
                    <p className="text-sm text-muted">{c.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="border-t border-line px-5 py-3 text-xs text-faint">Checked in your browser in {ms.toFixed(1)} ms.</p>
          </Card>

          <Card>
            <CardHeader
              title="See it catch an edit"
              description="Change one entry the way someone with database access might, and verify again."
            />
            <div className="px-5 py-4">
              {tampered && (
                <Notice tone="warn" className="mb-4">
                  {tampered}
                </Notice>
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={tamper} disabled={!!tampered}>
                  Edit one entry
                </Button>
                {tampered && (
                  <Button variant="ghost" onClick={reset}>
                    <RotateCcw className="size-4" aria-hidden="true" /> Restore the original
                  </Button>
                )}
                <Button
                  variant="ghost"
                  onClick={() => {
                    setLog(null);
                    setOriginal(null);
                    setReport(null);
                    setTampered(null);
                  }}
                >
                  Check another log
                </Button>
              </div>
            </div>
          </Card>

          <Details summary={`All ${log.events.length} entries`}>
            <Card className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-muted">
                  <tr className="border-b border-line">
                    <th scope="col" className="px-4 py-2 font-medium">#</th>
                    <th scope="col" className="px-4 py-2 font-medium">Type</th>
                    <th scope="col" className="px-4 py-2 font-medium">About</th>
                    <th scope="col" className="px-4 py-2 font-medium">Hash</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {log.events.map((e) => {
                    const broken = !report.chain.ok && report.chain.seq === e.seq;
                    return (
                      <tr key={e.seq} className={cn(broken && 'bg-bad-soft')}>
                        <td className="tabular px-4 py-2 text-muted">{e.seq}</td>
                        <td className="px-4 py-2">{e.type.replace('_', ' ')}</td>
                        <td className="px-4 py-2 text-muted">{e.subjectId ? log.roster[e.subjectId]?.name ?? e.subjectId : '—'}</td>
                        <td className="px-4 py-2 font-mono text-xs text-faint">{e.hash.slice(0, 16)}…</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          </Details>
        </>
      )}
    </div>
  );
}
