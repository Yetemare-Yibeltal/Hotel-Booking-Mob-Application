import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const API_BASE_URL = process.env.API_BASE_URL;

type LoginResponse = {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  user: {
    id: string;
    fullName: string;
    email: string | null;
    phone: string | null;
    roles: string[];
  };
};

type CurrentUser = LoginResponse['user'] & {
  hotels: Array<{
    role: string;
    hotel: {
      id: string;
      slug: string;
      name: string;
      nameAm: string | null;
    };
  }>;
};

export async function POST(request: NextRequest) {
  if (!API_BASE_URL) {
    return NextResponse.json(
      { message: 'The backend API URL is not configured.' },
      { status: 500 },
    );
  }

  try {
    const body = await request.json();

    if (
      typeof body.identifier !== 'string' ||
      typeof body.password !== 'string' ||
      !body.identifier.trim() ||
      !body.password
    ) {
      return NextResponse.json(
        { message: 'Enter your email or phone number and password.' },
        { status: 400 },
      );
    }

    const loginResponse = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: body.identifier.trim(),
        password: body.password,
      }),
      cache: 'no-store',
    });

    const tokens = (await loginResponse.json()) as LoginResponse & {
      message?: string | string[];
    };

    if (!loginResponse.ok) {
      const message = Array.isArray(tokens.message)
        ? tokens.message.join(', ')
        : tokens.message || 'Invalid email, phone number or password.';

      return NextResponse.json({ message }, { status: loginResponse.status });
    }

    if (!tokens.accessToken || !tokens.refreshToken) {
      return NextResponse.json(
        { message: 'The backend returned an invalid authentication response.' },
        { status: 502 },
      );
    }

    const profileResponse = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${tokens.accessToken}` },
      cache: 'no-store',
    });

    if (!profileResponse.ok) {
      return NextResponse.json(
        { message: 'Unable to load your account profile.' },
        { status: 502 },
      );
    }

    const profile = (await profileResponse.json()) as CurrentUser;
    const isPlatformAdmin = profile.roles.some((role) =>
      ['PLATFORM_ADMIN', 'SUPER_ADMIN'].includes(role),
    );

    if ((!profile.hotels || profile.hotels.length === 0) && !isPlatformAdmin) {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: tokens.refreshToken }),
        cache: 'no-store',
      }).catch(() => undefined);

      return NextResponse.json(
        { message: 'Your account does not have an active hotel staff membership.' },
        { status: 403 },
      );
    }

    const response = NextResponse.json({
      success: true,
      user: profile,
    });

    const secure = process.env.NODE_ENV === 'production';

    response.cookies.set('grace_access', tokens.accessToken, {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
      maxAge: tokens.expiresInSeconds,
    });

    response.cookies.set('grace_refresh', tokens.refreshToken, {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch {
    return NextResponse.json(
      { message: 'Unable to connect to the authentication service.' },
      { status: 502 },
    );
  }
}
