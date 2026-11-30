import type { Metadata } from 'next';
import { CheckCircle2, ScanLine } from 'lucide-react';
import { Badge, ButtonLink, Card, CardHeader, EmptyState, Meter, PageHeader } from '@/components/ui';
import { pageUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import { studentHome } from '@/lib/server/services/queries';
import { fmtDate, fmtTime, plural } from '@/lib/utils';
import { AppealButton } from './AppealButton';
import { DeviceBanner } from './DeviceBanner';

export const metadata: Metadata = { title: 'Attendance' };

type Row = Awaited<ReturnType<typeof studentHome>>['history'][number];

function statusOf(h: Row) {
  if (h.status === 'flagged') return <Badge tone="bad">Not in room at roll call</Badge>;
  if (h.status === 'absent') return <Badge>Absent</Badge>;
  if (h.corrected) return <Badge tone="accent">Present · corrected</Badge>;
  if (h.checkResult === 'present') return <Badge tone="ok">Present · checked</Badge>;
  if (h.late || h.deferred) return <Badge tone="warn">Present · sent offline</Badge>;
  return <Badge tone="ok">Present</Badge>;
}

export default async function StudentHome() {
  const user = await pageUser('student');
  const db = await getDb();
  const { classes, live, history } = await studentHome(db, user.studentId!);
  const firstName = user.name.split(' ')[0];

  return (
    <>
      <PageHeader title={`Hi, ${firstName}`} description="Your attendance this term, class by class." />

      <DeviceBanner userId={user.id} studentId={user.studentId!} />

      {live.map((l) =>
        l.checkedInAt ? (
          <Card key={l.id} className="mb-6 flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <p className="flex items-center gap-2 text-sm font-medium text-ok">
                <CheckCircle2 className="size-4" aria-hidden="true" /> You&apos;re checked in
              </p>
              <p className="mt-1 font-semibold">
                {l.code} · {l.title}
              </p>
            </div>
            <p className="text-sm text-muted">at {fmtTime(l.checkedInAt)} · stay for the roll call</p>
          </Card>
        ) : (
          <Card key={l.id} className="mb-6 border-ok/30 bg-ok-soft/60 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="flex items-center gap-2 text-sm font-medium text-ok">
                  <span className="size-2 rounded-full bg-ok" aria-hidden="true" /> Taking attendance now
                </p>
                <p className="mt-1 font-semibold">
                  {l.code} · {l.title}
                </p>
                <p className="text-sm text-muted">Started {fmtTime(l.openedAt)}</p>
              </div>
              <ButtonLink href="/app/student/scan" size="lg">
                <ScanLine className="size-5" aria-hidden="true" /> Scan the code
              </ButtonLink>
            </div>
          </Card>
        ),
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {classes.map((c) => {
          const p = c.percent ?? 0;
          const tone = c.percent === null ? 'neutral' : p >= 0.75 ? 'ok' : c.reachable ? 'warn' : 'bad';
          return (
            <Card key={c.classId} className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm text-muted">{c.code}</p>
                  <h2 className="truncate font-semibold">{c.title}</h2>
                </div>
                <p className="tabular text-3xl font-semibold">{c.percent === null ? '—' : `${Math.round(p * 100)}%`}</p>
              </div>
              <Meter value={p} threshold={0.75} tone={tone} label={`Attendance in ${c.code}`} className="mt-4" />
              <p className="tabular mt-2 text-sm text-muted">
                {c.attended} of {plural(c.held, 'class', 'classes')} so far · {c.remaining} left this term
              </p>
              <p className="mt-3 text-sm">
                {!c.reachable ? (
                  <span className="text-bad">
                    75% is out of reach this term even with full attendance. Talk to your head of department.
                  </span>
                ) : c.canMiss === 0 ? (
                  <span className="text-warn">Attend every remaining class to finish at 75%.</span>
                ) : (
                  <span>
                    You can miss <span className="font-semibold">{plural(c.canMiss, 'more class', 'more classes')}</span> and
                    still finish at 75%.
                  </span>
                )}
              </p>
            </Card>
          );
        })}
      </div>

      <Card className="mt-8">
        <CardHeader title="Recent classes" description="If something is wrong, appeal it. Your head of department decides, not the teacher." />
        {history.length === 0 ? (
          <EmptyState title="No classes yet" />
        ) : (
          <ul className="divide-y divide-line">
            {history.map((h) => (
              <li key={h.sessionId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="text-sm">
                    <span className="font-medium">{h.code}</span> <span className="text-muted">{h.title}</span>
                  </p>
                  <p className="text-sm text-faint">
                    {fmtDate(h.openedAt, { weekday: 'short' })}, {fmtTime(h.openedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {statusOf(h)}
                  {h.status !== 'present' &&
                    (h.appeal ? (
                      <Badge tone={h.appeal === 'accepted' ? 'ok' : h.appeal === 'rejected' ? 'neutral' : 'accent'}>
                        Appeal {h.appeal}
                      </Badge>
                    ) : (
                      <AppealButton sessionId={h.sessionId} />
                    ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
