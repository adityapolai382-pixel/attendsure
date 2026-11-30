import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui';
import { pageUser } from '@/lib/server/auth';
import { Scanner } from './Scanner';

export const metadata: Metadata = { title: 'Check in' };

export default async function ScanPage() {
  await pageUser('student');
  return (
    <>
      <PageHeader title="Check in" description="Point your camera at the code on the classroom screen." />
      <Scanner />
    </>
  );
}
