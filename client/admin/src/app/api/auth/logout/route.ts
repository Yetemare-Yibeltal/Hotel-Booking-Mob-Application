import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST() {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get('grace_refresh')?.value;

  if (refreshToken && process.env.API_BASE_URL) {
    try {
      await fetch(`${process.env.API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
        cache: 'no-store',
      });
    } catch {
      // The browser session is still cleared if the backend is unavailable.
    }
  }

  const response = NextResponse.json({ success: true });

  response.cookies.set('grace_access', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  response.cookies.set('grace_refresh', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  return response;
}
