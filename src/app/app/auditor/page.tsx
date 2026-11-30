import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Card, CardHeader, EmptyState, PageHeader } from '@/components/ui';
import { pageUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import { openAnomalies } from '@/lib/server/services/anomalies';
import { monthLabel } from '@/lib/server/services/guardian';
import { auditorHome } from '@/lib/server/services/queries';
import { fmtDate, fmtDateTime } from '@/lib/utils';
import { DisputeActions, DrawInspections, RunChecks } from './Actions';

export const metadata: Metadata = { title: 'Overview' };

const TEST_LABEL: Record<string, { title: string; explain: string }> = {
  heaping: {
    title: 'Round-number heaping',
    explain: 'Counts that people make up tend to end in 0 or 5. Real counts end in any digit about equally.',
  },
  low_variance: {
    title: 'Too little day-to-day change',
    explain: 'Real classes go up and down with illness, rain and festivals. This register barely moves.',
  },
  identical_run: {
    title: 'Same count, day after day',
    explain: 'The exact same number reported several school days in a row.',
  },
  perfect_reconciliation: {
    title: 'Headcount always matches exactly',
    explain: 'Small honest differences are normal. A perfect match every day can mean one number was copied.',
  },
};

const REASON: Record<string, string> = {
  absent_marked_present: 'Child was absent but marked present',
  meals_not_received: "Meals recorded that the child didn't get",
  other: 'Other',
};

function pText(p: number | null) {
  if (p == null) return null;
  return p < 0.0001 ? 'p < 0.0001' : `p = ${p.toFixed(4)}`;
}

export default async function AuditorHome() {
  await pageUser('auditor');
  const db = await getDb();
  const [data, warnings] = await Promise.all([auditorHome(db), openAnomalies(db)]);
  const r = data.responses;

  return (
    <>
      <PageHeader
        eyebrow="Khordha district"
        title="Overview"
        description="Complaints from parents, statistical warnings and surprise inspections. Schools can't see this page."
      />

      <Card className="mb-6 grid grid-cols-2 sm:grid-cols-4 sm:divide-x sm:divide-line">
        <div className="px-5 py-4">
          <p className="text-sm text-muted">Parents who replied</p>
          <p className="tabular mt-1 text-2xl font-semibold">
            {r ? r.confirmed + r.disputed : 0}
            <span className="text-base font-normal text-faint"> / {r?.total ?? 0}</span>
          </p>
          <p className="text-xs text-faint">to this month&apos;s SMS</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-sm text-muted">Open complaints</p>
          <p className="tabular mt-1 text-2xl font-semibold">{data.openDisputes.length}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-sm text-muted">Warnings</p>
          <p className="tabular mt-1 text-2xl font-semibold">{warnings.length}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-sm text-muted">Inspections due</p>
          <p className="tabular mt-1 text-2xl font-semibold">{data.scheduled.length}</p>
        </div>
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Complaints from parents" description="Sent straight here from the monthly SMS. The school is not told." />
          {data.openDisputes.length === 0 ? (
            <EmptyState title="No open complaints" />
          ) : (
            <ul className="divide-y divide-line">
              {data.openDisputes.map((d) => (
                <li key={d.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-medium">{d.school}</p>
                    <span className="font-mono text-xs text-faint">{d.id}</span>
                  </div>
                  <p className="mt-0.5 text-sm text-muted">
                    {d.child} · {monthLabel(d.month)} · school recorded {d.daysPresent} of {d.schoolDays} days
                  </p>
                  <p className="mt-2 text-sm">
                    <Badge tone={d.status === 'investigating' ? 'accent' : 'warn'}>
                      {d.status === 'investigating' ? 'Investigating' : 'New'}
                    </Badge>{' '}
                    {REASON[d.reason]}
                  </p>
                  {d.details && <blockquote className="mt-2 border-l-2 border-line pl-3 text-sm text-muted">{d.details}</blockquote>}
                  <DisputeActions id={d.id} status={d.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Statistical warnings"
            description="Patterns that honest counting rarely produces. A reason to inspect, not proof."
            action={<RunChecks />}
          />
          {warnings.length === 0 ? (
            <EmptyState title="No warnings" />
          ) : (
            <ul className="divide-y divide-line">
              {warnings.map(({ a, school }) => {
                const label = TEST_LABEL[a.test] ?? { title: a.test, explain: '' };
                return (
                  <li key={a.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-medium">
                        {school} <span className="font-normal text-muted">· Class {a.classLabel}</span>
                      </p>
                      <Badge tone={a.severity === 'high' ? 'bad' : a.severity === 'medium' ? 'warn' : 'neutral'}>
                        {a.severity === 'high' ? 'Strong signal' : a.severity === 'medium' ? 'Signal' : 'Worth a look'}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm font-medium">{label.title}</p>
                    <p className="text-sm text-muted">{a.summary}</p>
                    <p className="mt-1 text-xs text-faint">
                      {label.explain} {pText(a.pValue) && <span className="font-mono">{pText(a.pValue)}</span>} · {fmtDate(a.windowStart)} –{' '}
                      {fmtDate(a.windowEnd)}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Card>
          <CardHeader
            title="Surprise inspections"
            description="Classes are drawn at random after they happen, so nobody can prepare for the visit."
            action={<DrawInspections />}
          />
          {data.scheduled.length === 0 ? (
            <EmptyState title="None scheduled" />
          ) : (
            <ul className="divide-y divide-line text-sm">
              {data.scheduled.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span>
                    <span className="font-medium">{s.school}</span>
                    <span className="block text-muted">
                      {s.code} · {fmtDateTime(s.openedAt)}
                    </span>
                  </span>
                  <Link href={`/app/session/${s.sessionId}`} className="font-medium text-accent-fg hover:underline">
                    Open
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Recently sealed classes" description="Open any record, or verify its log independently." />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted">
                <tr className="border-b border-line">
                  <th scope="col" className="px-5 py-2.5 font-medium">Where</th>
                  <th scope="col" className="px-5 py-2.5 font-medium">When</th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">Present</th>
                  <th scope="col" className="px-5 py-2.5"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.recentSessions.map((s) => (
                  <tr key={s.id}>
                    <td className="px-5 py-2.5">
                      <span className="block max-w-[16rem] truncate">{s.school}</span>
                      <span className="text-muted">{s.code}</span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-2.5 text-muted">{fmtDateTime(s.openedAt)}</td>
                    <td className="tabular px-5 py-2.5 text-right">
                      {s.present} <span className="text-faint">/ {s.enrolled}</span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-2.5 text-right">
                      <Link href={`/app/session/${s.id}`} className="font-medium text-accent-fg hover:underline">
                        Open
                      </Link>
                      <span className="px-1.5 text-line-strong">·</span>
                      <Link href={`/verify?session=${s.id}`} className="font-medium text-accent-fg hover:underline">
                        Verify
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
