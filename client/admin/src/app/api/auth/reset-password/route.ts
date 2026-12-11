import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (
      typeof body !== 'object' ||
      body === null ||
      !('token' in body) ||
      !('password' in body) ||
      typeof body.token !== 'string' ||
      typeof body.password !== 'string'
    ) {
      return NextResponse.json(
        { message: 'A valid reset token and password are required.' },
        { status: 400 },
      );
    }

    if (
      body.token.length < 32 ||
      body.token.length > 200 ||
      body.password.length < 8 ||
      body.password.length > 72
    ) {
      return NextResponse.json(
        { message: 'The reset token or password does not meet the requirements.' },
        { status: 400 },
      );
    }

    const apiBaseUrl = process.env.API_BASE_URL;

    if (!apiBaseUrl) {
      return NextResponse.json(
        { message: 'The authentication service is not configured.' },
        { status: 500 },
      );
    }

    const response = await fetch(`${apiBaseUrl.replace(/\/$/, '')}/auth/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        token: body.token,
        password: body.password,
      }),
      cache: 'no-store',
    });

    const data = await response.json().catch(() => ({
      message: 'Unable to process your password reset.',
    }));

    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { message: 'Unable to contact the authentication service.' },
      { status: 502 },
    );
  }
}
