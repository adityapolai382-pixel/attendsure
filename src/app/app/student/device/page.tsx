import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui';
import { pageUser } from '@/lib/server/auth';
import { env } from '@/lib/server/env';
import { DeviceSetup } from './DeviceSetup';

export const metadata: Metadata = { title: 'This phone' };

export default async function DevicePage() {
  const user = await pageUser('student');
  return (
    <>
      <PageHeader
        title="This phone"
        description="Your check-ins are signed by a key that lives only on your phone. One phone per student."
      />
      <DeviceSetup userId={user.id} studentId={user.studentId!} demo={env.demoMode} />
    </>
  );
}
