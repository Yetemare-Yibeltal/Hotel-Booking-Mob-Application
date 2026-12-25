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

  if (accessToken) {
    const apiBase = process.env.API_BASE_URL;

    if (apiBase) {
      try {
        const response = await fetch(`${apiBase}/auth/me`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
          signal: AbortSignal.timeout(8000),
        });

        if (response.status === 401 && !refreshToken) {
          redirect('/login');
        }

        if (response.ok) {
          const profile = await response.json();
          const roles = Array.isArray(profile.roles) ? profile.roles : [];

          if (roles.includes('PLATFORM_ADMIN') || roles.includes('SUPER_ADMIN')) {
            redirect('/platform/overview');
          }
        }
      } catch (error) {
        if (error && typeof error === 'object' && 'digest' in error) {
          throw error;
        }
        // The client dashboard will retry profile loading and handle token refresh.
      }
    }
  }

  return <DashboardHome />;
}
