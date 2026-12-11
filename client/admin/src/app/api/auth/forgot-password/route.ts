import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (
      typeof body !== 'object' ||
      body === null ||
      !('email' in body) ||
      typeof body.email !== 'string'
    ) {
      return NextResponse.json({ message: 'A valid email address is required.' }, { status: 400 });
    }

    const apiBaseUrl = process.env.API_BASE_URL;

    if (!apiBaseUrl) {
      return NextResponse.json(
        { message: 'The authentication service is not configured.' },
        { status: 500 },
      );
    }

    const response = await fetch(`${apiBaseUrl.replace(/\/$/, '')}/auth/forgot-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: body.email }),
      cache: 'no-store',
    });

    const data = await response.json().catch(() => ({
      message: 'Unable to process your request.',
    }));

    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { message: 'Unable to contact the authentication service.' },
      { status: 502 },
    );
  }
}
