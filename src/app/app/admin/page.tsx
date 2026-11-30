import type { Metadata } from 'next';
import { eq } from 'drizzle-orm';
import { Badge, Card, CardHeader, EmptyState, PageHeader } from '@/components/ui';
import { pageUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import { institutions } from '@/lib/server/db/schema';
import { pendingAppeals } from '@/lib/server/services/appeals';
import { pendingDeviceRequests } from '@/lib/server/services/devices';
import { adminHome } from '@/lib/server/services/queries';
import { fmtDate, pct } from '@/lib/utils';
import { AppealDecision, DeviceDecision } from './Decisions';

export const metadata: Metadata = { title: 'Overview' };

export default async function AdminHome() {
  const user = await pageUser('admin');
  const db = await getDb();
  const instId = user.institutionId!;
  const [[inst], data, appeals, devices] = await Promise.all([
    db.select().from(institutions).where(eq(institutions.id, instId)),
    adminHome(db, instId),
    pendingAppeals(db, instId),
    pendingDeviceRequests(db, instId),
  ]);
  const waiting = appeals.length + devices.length;

  return (
    <>
      <PageHeader eyebrow={inst?.name} title="Overview" description="Decisions waiting for you, and who is at risk under the 75% rule." />

      <Card className="mb-6 grid grid-cols-2 sm:grid-cols-4 sm:divide-x sm:divide-line">
        <div className="px-5 py-4">
          <p className="text-sm text-muted">Classes this week</p>
          <p className="tabular mt-1 text-2xl font-semibold">{data.week?.sessions ?? 0}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-sm text-muted">Average turnout</p>
          <p className="tabular mt-1 text-2xl font-semibold">{pct(data.week?.turnout)}</p>
          <p className="text-xs text-faint">last 7 days</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-sm text-muted">Not in room at roll call</p>
          <p className="tabular mt-1 text-2xl font-semibold">{data.checks?.caught ?? 0}</p>
          <p className="text-xs text-faint">of {data.checks?.checked ?? 0} names called this term</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-sm text-muted">Waiting for you</p>
          <p className={`tabular mt-1 text-2xl font-semibold ${waiting ? 'text-accent-fg' : ''}`}>{waiting}</p>
        </div>
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Appeals"
            description="Students asking for a record to be corrected. Accepting adds a signed correction; nothing is overwritten."
          />
          {appeals.length === 0 ? (
            <EmptyState title="No appeals waiting" />
          ) : (
            <ul className="divide-y divide-line">
              {appeals.map((a) => (
                <li key={a.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-medium">
                      {a.studentName} <span className="font-normal text-faint">{a.rollNo}</span>
                    </p>
                    <p className="text-sm text-muted">
                      {a.classCode} · {fmtDate(a.sessionAt, { weekday: 'short' })}
                    </p>
                  </div>
                  <p className="mt-1 text-sm">
                    {a.status === 'flagged' ? (
                      <Badge tone="bad">Not in room at roll call</Badge>
                    ) : (
                      <Badge>Marked absent</Badge>
                    )}
                  </p>
                  <blockquote className="mt-2 border-l-2 border-line pl-3 text-sm text-muted">{a.reason}</blockquote>
                  <AppealDecision id={a.id} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Phone changes" description="A new phone only replaces the old one once you approve it." />
          {devices.length === 0 ? (
            <EmptyState title="No requests waiting" />
          ) : (
            <ul className="divide-y divide-line">
              {devices.map((d) => (
                <li key={d.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-medium">
                      {d.studentName} <span className="font-normal text-faint">{d.rollNo}</span>
                    </p>
                    <p className="text-sm text-muted">{fmtDate(d.createdAt)}</p>
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    New device: {d.label}. “{d.reason}”
                  </p>
                  <DeviceDecision id={d.id} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Below 75%" description="Students currently under the attendance needed to sit the exam." />
        {data.atRisk.length === 0 ? (
          <EmptyState title="Everyone is above 75%" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted">
                <tr className="border-b border-line">
                  <th scope="col" className="px-5 py-2.5 font-medium">Student</th>
                  <th scope="col" className="px-5 py-2.5 font-medium">Class</th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">Attended</th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">Now</th>
                  <th scope="col" className="px-5 py-2.5 font-medium">Outlook</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.atRisk.map((r) => (
                  <tr key={`${r.studentId}-${r.classId}`}>
                    <td className="px-5 py-2.5">
                      {r.name} <span className="text-faint">{r.rollNo}</span>
                    </td>
                    <td className="px-5 py-2.5 text-muted">{r.code}</td>
                    <td className="tabular px-5 py-2.5 text-right">
                      {r.attended} / {r.held}
                    </td>
                    <td className="tabular px-5 py-2.5 text-right font-medium">{pct(r.percent)}</td>
                    <td className="px-5 py-2.5">
                      {r.reachable ? (
                        <Badge tone="warn">Can still reach 75% · may miss {r.canMiss}</Badge>
                      ) : (
                        <Badge tone="bad">Can&apos;t reach 75%</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="mt-6">
        <CardHeader title="Classes" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-muted">
              <tr className="border-b border-line">
                <th scope="col" className="px-5 py-2.5 font-medium">Class</th>
                <th scope="col" className="px-5 py-2.5 font-medium">Teacher</th>
                <th scope="col" className="px-5 py-2.5 text-right font-medium">Held</th>
                <th scope="col" className="px-5 py-2.5 text-right font-medium">Avg. turnout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.classes.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-2.5">
                    <span className="font-medium">{c.code}</span> <span className="text-muted">{c.title}</span>
                  </td>
                  <td className="px-5 py-2.5 text-muted">{c.teacher}</td>
                  <td className="tabular px-5 py-2.5 text-right">{c.held}</td>
                  <td className="tabular px-5 py-2.5 text-right">{pct(c.turnout)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
