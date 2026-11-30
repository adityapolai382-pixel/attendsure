import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, ButtonLink, Card, CardHeader, EmptyState, PageHeader } from '@/components/ui';
import { pageUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import { teacherHome } from '@/lib/server/services/queries';
import { fmtDate, fmtDateTime, fmtTime, pct } from '@/lib/utils';
import { StartSessionButton } from './StartSessionButton';

export const metadata: Metadata = { title: 'Classes' };

function greeting() {
  const h = Number(new Date().toLocaleString('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default async function TeacherHome() {
  const user = await pageUser('teacher');
  const db = await getDb();
  const { classes, recent } = await teacherHome(db, user.id);
  const firstName = user.name.replace(/^(Dr|Prof)\.?\s+/, '').split(' ')[0];

  return (
    <>
      <PageHeader
        eyebrow={fmtDate(Date.now(), { weekday: 'long', month: 'long' })}
        title={`${greeting()}, ${firstName}`}
        description="Start a class when you're ready. The code goes on the projector and students scan it."
      />

      <div className="grid gap-4 md:grid-cols-2">
        {classes.map((c) => (
          <Card key={c.id} className="flex flex-col">
            <div className="flex items-start justify-between gap-3 px-5 pt-5">
              <div className="min-w-0">
                <p className="text-sm text-muted">{c.code}</p>
                <h2 className="truncate text-lg font-semibold">{c.title}</h2>
              </div>
              {c.openId ? (
                <Badge tone="ok">In progress</Badge>
              ) : (
                <Badge>{c.mode === 'school' ? 'Register + headcount' : 'Phone check-in'}</Badge>
              )}
            </div>
            <dl className="grid grid-cols-3 gap-2 px-5 py-4 text-sm">
              <div>
                <dt className="text-muted">On roll</dt>
                <dd className="tabular mt-0.5 font-medium">{c.enrolled}</dd>
              </div>
              <div>
                <dt className="text-muted">{c.mode === 'school' ? 'Days' : 'Classes'} held</dt>
                <dd className="tabular mt-0.5 font-medium">{c.held}</dd>
              </div>
              <div>
                <dt className="text-muted">Avg. turnout</dt>
                <dd className="tabular mt-0.5 font-medium">{pct(c.turnout)}</dd>
              </div>
            </dl>
            <div className="mt-auto border-t border-line px-5 py-3">
              {c.openId ? (
                <ButtonLink href={`/app/teacher/session/${c.openId}`} size="sm">
                  Return to class
                </ButtonLink>
              ) : (
                <StartSessionButton classId={c.id} label={c.mode === 'school' ? 'Take today’s register' : 'Start class'} />
              )}
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-8">
        <CardHeader title="Recent classes" description="Every class is sealed when it closes. Open one to see who was checked." />
        {recent.length === 0 ? (
          <EmptyState title="No classes yet">Classes you run will appear here.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted">
                <tr className="border-b border-line">
                  <th scope="col" className="px-5 py-2.5 font-medium">When</th>
                  <th scope="col" className="px-5 py-2.5 font-medium">Class</th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">Present</th>
                  <th scope="col" className="px-5 py-2.5 font-medium">Status</th>
                  <th scope="col" className="px-5 py-2.5"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {recent.map((s) => (
                  <tr key={s.id} className="hover:bg-subtle/60">
                    <td className="whitespace-nowrap px-5 py-3">
                      {s.status === 'open' ? `Today, ${fmtTime(s.openedAt)}` : fmtDateTime(s.openedAt)}
                    </td>
                    <td className="px-5 py-3">
                      <span className="font-medium">{s.code}</span> <span className="text-muted">{s.title}</span>
                    </td>
                    <td className="tabular whitespace-nowrap px-5 py-3 text-right">
                      {s.present} <span className="text-faint">/ {s.enrolled}</span>
                    </td>
                    <td className="px-5 py-3">
                      {s.status === 'open' ? (
                        <Badge tone="ok">Open</Badge>
                      ) : s.flagged ? (
                        <Badge tone="warn">{s.flagged} flagged</Badge>
                      ) : (
                        <Badge>Sealed</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link href={`/app/teacher/session/${s.id}`} className="font-medium text-accent-fg hover:underline">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
