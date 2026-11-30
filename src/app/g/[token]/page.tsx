import type { Metadata } from 'next';
import { getDb } from '@/lib/server/db';
import { DEMO_GUARDIAN_TOKEN } from '@/lib/server/demo-accounts';
import { env } from '@/lib/server/env';
import { summaryByToken } from '@/lib/server/services/guardian';
import { GuardianView } from './GuardianView';

export const metadata: Metadata = { title: 'Monthly attendance', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** Opened from the monthly SMS. No account: the unguessable link is the credential. */
export default async function GuardianPage({ params }: { params: { token: string } }) {
  const db = await getDb();
  const row = await summaryByToken(db, params.token);
  return (
    <GuardianView
      token={params.token}
      repeatable={env.demoMode && params.token === DEMO_GUARDIAN_TOKEN}
      data={
        row
          ? {
              guardian: row.guardianName ?? '',
              child: row.childName,
              school: row.school,
              month: row.summary.month,
              present: row.summary.daysPresent,
              days: row.summary.schoolDays,
              meals: row.summary.mealsServed,
              status: row.summary.status,
            }
          : null
      }
    />
  );
}
