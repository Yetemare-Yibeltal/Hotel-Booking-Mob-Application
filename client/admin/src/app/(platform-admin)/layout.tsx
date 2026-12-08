import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import PlatformAdminShell from '@/components/platform-admin-shell';

export const dynamic = 'force-dynamic';

export default async function PlatformAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();

  const accessToken = cookieStore.get('grace_access')?.value;
  const refreshToken = cookieStore.get('grace_refresh')?.value;

  if (!accessToken && !refreshToken) {
    redirect('/login');
  }

  return <PlatformAdminShell>{children}</PlatformAdminShell>;
}
