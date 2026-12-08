import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import HotelAdminShell from '@/components/hotel-admin-shell';

export const dynamic = 'force-dynamic';

export default async function HotelAdminLayout({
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

  return <HotelAdminShell>{children}</HotelAdminShell>;
}
