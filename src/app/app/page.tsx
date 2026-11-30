import { redirect } from 'next/navigation';
import { pageUser } from '@/lib/server/auth';

export default async function AppIndex() {
  const user = await pageUser();
  redirect(`/app/${user.role}`);
}
