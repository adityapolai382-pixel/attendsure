import { Download, ShieldCheck } from 'lucide-react';
import { Badge, ButtonLink, Card, CardHeader, Details, PageHeader } from '@/components/ui';
import { buttonClass } from '@/components/ui';
import { fmtDateTime, fmtTime, pct } from '@/lib/utils';
import { SpotCheckPanel, type CheckItem } from './SpotCheckPanel';

export interface RosterRow {
  studentId: string;
  name: string;
  rollNo: string;
  status: 'present' | 'absent' | 'flagged' | null;
  sampled: boolean | null;
  checkResult: 'present' | 'absent' | null;
  deferred: boolean | null;
  late: boolean | null;
  corrected: boolean | null;
  checkedInAt: Date | null;
}

interface Props {
  session: {
    id: string;
    mode: 'college' | 'school';
    openedAt: Date;
    closedAt: Date | null;
    presentCount: number;
    enrolledCount: number;
    sealedRoot: string | null;
    headSeq: number;
  };
  cls: { code: string; title: string };
  roster: RosterRow[];
  seal: { keyId: string; signature: string; sample: string[]; deferred: string[] } | null;
  register: { headcount: number; meals: number; reconciled: boolean; note: string | null } | null;
  canAct: boolean;
  backHref: string;
}

function statusBadge(r: RosterRow) {
  if (r.status === 'flagged') return <Badge tone="bad">Not in room at roll call</Badge>;
  if (r.status === 'absent' || !r.status) return <Badge>Absent</Badge>;
  if (r.corrected) return <Badge tone="accent">Present · corrected on appeal</Badge>;
  if (r.late) return <Badge tone="warn">Present · synced after close</Badge>;
  if (r.deferred) return <Badge tone="warn">Present · checked in offline</Badge>;
  return <Badge tone="ok">Present</Badge>;
}

export function SealedView({ session, cls, roster, seal, register, canAct, backHref }: Props) {
  const flagged = roster.filter((r) => r.status === 'flagged').length;
  const checkItems: CheckItem[] = roster
    .filter((r) => r.sampled)
    .map((r) => ({
      studentId: r.studentId,
      name: r.name,
      rollNo: r.rollNo,
      reason: r.late ? 'late' : r.deferred ? 'deferred' : 'sample',
      result: r.checkResult,
    }));

  return (
    <>
      <PageHeader
        eyebrow={
          <a href={backHref} className="hover:text-fg">
            ← {cls.code}
          </a>
        }
        title={cls.title}
        description={`${fmtDateTime(session.openedAt)}${session.closedAt ? ` – ${fmtTime(session.closedAt)}` : ''}`}
        action={
          <div className="flex gap-2">
            <a href={`/api/sessions/${session.id}/export`} className={buttonClass('secondary')} download>
              <Download className="size-4" aria-hidden="true" /> Download log
            </a>
            <ButtonLink href={`/verify?session=${session.id}`} variant="secondary">
              <ShieldCheck className="size-4" aria-hidden="true" /> Verify
            </ButtonLink>
          </div>
        }
      />

      <Card className="mb-6 grid grid-cols-2 divide-line sm:grid-cols-4 sm:divide-x">
        <div className="px-5 py-4">
          <p className="text-sm text-muted">Present</p>
          <p className="tabular mt-1 text-2xl font-semibold">
            {session.presentCount}
            <span className="text-base font-normal text-faint"> / {session.enrolledCount}</span>
          </p>
          <p className="text-xs text-faint">{pct(session.enrolledCount ? session.presentCount / session.enrolledCount : 0)}</p>
        </div>
        {register ? (
          <>
            <div className="px-5 py-4">
              <p className="text-sm text-muted">Headcount</p>
              <p className="tabular mt-1 text-2xl font-semibold">{register.headcount}</p>
              <p className="text-xs text-faint">{register.reconciled ? 'Matches the register' : 'Differs, note added'}</p>
            </div>
            <div className="px-5 py-4">
              <p className="text-sm text-muted">Mid-day meals</p>
              <p className="tabular mt-1 text-2xl font-semibold">{register.meals}</p>
            </div>
            <div className="px-5 py-4">
              <p className="text-sm text-muted">Absent</p>
              <p className="tabular mt-1 text-2xl font-semibold">{session.enrolledCount - session.presentCount}</p>
            </div>
          </>
        ) : (
          <>
            <div className="px-5 py-4">
              <p className="text-sm text-muted">Roll call</p>
              <p className="tabular mt-1 text-2xl font-semibold">{checkItems.length}</p>
              <p className="text-xs text-faint">names checked</p>
            </div>
            <div className="px-5 py-4">
              <p className="text-sm text-muted">Not in room</p>
              <p className={`tabular mt-1 text-2xl font-semibold ${flagged ? 'text-bad' : ''}`}>{flagged}</p>
            </div>
            <div className="px-5 py-4">
              <p className="text-sm text-muted">Offline check-ins</p>
              <p className="tabular mt-1 text-2xl font-semibold">{roster.filter((r) => r.deferred).length}</p>
            </div>
          </>
        )}
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <Card>
          <CardHeader title="Register" description={`${roster.length} on the roll`} />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted">
                <tr className="border-b border-line">
                  <th scope="col" className="px-5 py-2.5 font-medium">Roll</th>
                  <th scope="col" className="px-5 py-2.5 font-medium">Name</th>
                  <th scope="col" className="px-5 py-2.5 font-medium">Status</th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {roster.map((r) => (
                  <tr key={r.studentId}>
                    <td className="tabular whitespace-nowrap px-5 py-2.5 text-muted">{r.rollNo}</td>
                    <td className="px-5 py-2.5">{r.name}</td>
                    <td className="px-5 py-2.5">{statusBadge(r)}</td>
                    <td className="tabular whitespace-nowrap px-5 py-2.5 text-right text-faint">
                      {r.checkedInAt && r.status !== 'absent' ? fmtTime(r.checkedInAt) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-6">
          {checkItems.length > 0 &&
            (canAct ? (
              <SpotCheckPanel sessionId={session.id} items={checkItems} />
            ) : (
              <Card>
                <CardHeader title="Roll call" description={`${checkItems.length} names were checked`} />
                <ul className="divide-y divide-line text-sm">
                  {checkItems.map((i) => (
                    <li key={i.studentId} className="flex items-center justify-between px-5 py-2.5">
                      <span>{i.name}</span>
                      {i.result === 'present' ? <Badge tone="ok">Here</Badge> : i.result === 'absent' ? <Badge tone="bad">Not here</Badge> : <Badge>Not recorded</Badge>}
                    </li>
                  ))}
                </ul>
              </Card>
            ))}

          <Card className="p-5">
            <h2 className="font-semibold">Sealed record</h2>
            <p className="mt-1 text-sm text-muted">
              This register is a chain of {session.headSeq} signed entries. Changing any of them, even by editing the database
              directly, breaks the chain. Corrections are added as new entries with a name and a reason.
            </p>
            {register?.note && (
              <p className="mt-3 rounded-lg bg-subtle px-3 py-2 text-sm">
                <span className="font-medium">Teacher&apos;s note:</span> {register.note}
              </p>
            )}
            <Details summary="Technical details" className="mt-4">
              <dl className="space-y-3">
                <div>
                  <dt className="text-xs text-faint">Sealed root (SHA-256)</dt>
                  <dd className="hash mt-0.5">{session.sealedRoot}</dd>
                </div>
                {seal && (
                  <>
                    <div>
                      <dt className="text-xs text-faint">Signed by server key</dt>
                      <dd className="hash mt-0.5">{seal.keyId}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-faint">Signature (ECDSA P-256)</dt>
                      <dd className="hash mt-0.5">{seal.signature}</dd>
                    </div>
                  </>
                )}
              </dl>
            </Details>
          </Card>
        </div>
      </div>
    </>
  );
}
