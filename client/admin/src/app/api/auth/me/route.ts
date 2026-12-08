import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

type RefreshedTokens = {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
};

export async function GET() {
  const cookieStore = await cookies();
  let accessToken = cookieStore.get('grace_access')?.value;
  const refreshToken = cookieStore.get('grace_refresh')?.value;
  const apiBase = process.env.API_BASE_URL;

  if (!apiBase) {
    return NextResponse.json({ message: 'Backend API is not configured.' }, { status: 500 });
  }

  if (!accessToken && !refreshToken) {
    return NextResponse.json({ message: 'Not authenticated.' }, { status: 401 });
  }

  try {
    let upstream = accessToken
      ? await fetch(`${apiBase}/auth/me`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
        })
      : null;

    let newTokens: RefreshedTokens | null = null;

    if (!upstream || upstream.status === 401) {
      if (!refreshToken) {
        return NextResponse.json({ message: 'Session expired.' }, { status: 401 });
      }

      const refreshResponse = await fetch(`${apiBase}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
        cache: 'no-store',
      });

      if (!refreshResponse.ok) {
        const response = NextResponse.json(
          { message: 'Your session has expired. Please sign in again.' },
          { status: 401 },
        );
        response.cookies.delete('grace_access');
        response.cookies.delete('grace_refresh');
        return response;
      }

      newTokens = (await refreshResponse.json()) as RefreshedTokens;
      accessToken = newTokens.accessToken;

      upstream = await fetch(`${apiBase}/auth/me`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      });
    }

    if (!upstream) {
      return NextResponse.json({ message: 'Unable to load your account.' }, { status: 502 });
    }

    const data = await upstream.json();
    const response = NextResponse.json(data, { status: upstream.status });

    if (newTokens) {
      const secure = process.env.NODE_ENV === 'production';

      response.cookies.set('grace_access', newTokens.accessToken, {
        httpOnly: true,
        secure,
        sameSite: 'lax',
        path: '/',
        maxAge: newTokens.expiresInSeconds,
      });

      response.cookies.set('grace_refresh', newTokens.refreshToken, {
        httpOnly: true,
        secure,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    return response;
  } catch {
    return NextResponse.json(
      { message: 'Unable to connect to the backend.' },
      { status: 502 },
    );
  }
}
