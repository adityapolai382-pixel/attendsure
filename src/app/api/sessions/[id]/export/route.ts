import { getDb } from '@/lib/server/db';
import { requireUser } from '@/lib/server/auth';
import { sessionFor } from '@/lib/server/access';
import { route } from '@/lib/server/http';
import { exportSession } from '@/lib/server/services/sessions';

export const dynamic = 'force-dynamic';

export const GET = route<{ id: string }>(async (_req, { params }) => {
  const user = await requireUser('teacher', 'admin', 'auditor');
  const db = await getDb();
  await sessionFor(db, user, params.id, 'read');
  const log = await exportSession(db, params.id);
  return new Response(JSON.stringify(log, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="upasthiti-${log.session.classCode}-${params.id}.json"`,
      'Cache-Control': 'no-store',
    },
  });
});
