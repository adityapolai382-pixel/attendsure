import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LiveHub } from '@/components/session/LiveHub';
import { SchoolRegister } from '@/components/session/SchoolRegister';
import { SealedView } from '@/components/session/SealedView';
import { pageUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import { env } from '@/lib/server/env';
import { likelyAbsentFirst } from '@/lib/server/services/queries';
import { sealedSessionView } from '@/lib/server/services/session-view';

export const metadata: Metadata = { title: 'Class' };

export default async function TeacherSessionPage({ params }: { params: { id: string } }) {
  const user = await pageUser('teacher');
  const db = await getDb();
  const view = await sealedSessionView(db, params.id);
  if (!view || view.session.teacherId !== user.id) notFound();
  const { session, cls } = view;

  if (session.status === 'open' && session.mode === 'college') {
    return (
      <LiveHub sessionId={session.id} classCode={cls.code} classTitle={cls.title} enrolled={session.enrolledCount} demo={env.demoMode} />
    );
  }
  if (session.status === 'open') {
    const kids = await likelyAbsentFirst(db, cls.id);
    return (
      <SchoolRegister
        sessionId={session.id}
        classTitle={cls.title}
        roll={kids.map((k) => ({ id: k.id, name: k.name, rollNo: k.rollNo, absentLast: !!k.absentLast, risk: k.risk }))}
      />
    );
  }
  return (
    <SealedView
      session={session}
      cls={cls}
      roster={view.roster}
      seal={view.seal}
      register={view.register}
      canAct
      backHref="/app/teacher"
    />
  );
}
