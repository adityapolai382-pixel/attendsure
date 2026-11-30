import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SealedView } from '@/components/session/SealedView';
import { pageUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import { sealedSessionView } from '@/lib/server/services/session-view';

export const metadata: Metadata = { title: 'Class record' };

/** Read-only view of a sealed class for the head of department and the district auditor. */
export default async function SessionRecordPage({ params }: { params: { id: string } }) {
  const user = await pageUser('admin', 'auditor');
  const db = await getDb();
  const view = await sealedSessionView(db, params.id);
  if (!view || view.session.status !== 'sealed') notFound();
  if (user.role === 'admin' && view.cls.institutionId !== user.institutionId) notFound();
  return (
    <SealedView
      session={view.session}
      cls={view.cls}
      roster={view.roster}
      seal={view.seal}
      register={view.register}
      canAct={false}
      backHref={`/app/${user.role}`}
    />
  );
}
