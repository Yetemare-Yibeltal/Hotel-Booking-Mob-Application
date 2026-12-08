import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import DashboardHome from './dashboard-home';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get('grace_access')?.value;
  const refreshToken = cookieStore.get('grace_refresh')?.value;

  if (!accessToken && !refreshToken) {
    redirect('/login');
  }

  return <DashboardHome />;
}
