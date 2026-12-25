import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

type RouteContext = {
  params: Promise<{ ticketId: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json(
        { message: 'Your session has expired. Please sign in again.' },
        { status: 401 },
      );
    }

    const body = await request.json();

    if (typeof body.body !== 'string' || !body.body.trim() || body.body.length > 10000) {
      return NextResponse.json(
        { message: 'A message between 1 and 10000 characters is required.' },
        { status: 400 },
      );
    }

    if (body.isInternal !== undefined && typeof body.isInternal !== 'boolean') {
      return NextResponse.json({ message: 'isInternal must be a boolean.' }, { status: 400 });
    }

    const { ticketId } = await context.params;

    const apiBaseUrl = (process.env.API_BASE_URL || 'http://localhost:4000/api/v1').replace(
      /\/+$/,
      '',
    );

    const upstreamResponse = await fetch(
      `${apiBaseUrl}/platform/admin/support/tickets/${encodeURIComponent(ticketId)}/messages`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          body: body.body.trim(),
          isInternal: body.isInternal ?? false,
        }),
        cache: 'no-store',
      },
    );

    const responseBody = await upstreamResponse.text();

    return new NextResponse(responseBody, {
      status: upstreamResponse.status,
      headers: {
        'Content-Type': upstreamResponse.headers.get('content-type') || 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json({ message: 'Unable to send support message.' }, { status: 502 });
  }
}
