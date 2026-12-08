import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
  }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { hotelId } = await context.params;

    if (!hotelId || hotelId.trim().length === 0) {
      return NextResponse.json({ message: 'A valid hotel ID is required.' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json(
        { message: 'Your session has expired. Please sign in again.' },
        { status: 401 },
      );
    }

    const apiBaseUrl = (process.env.API_BASE_URL || 'http://localhost:4000/api/v1').replace(
      /\/+$/,
      '',
    );

    const upstreamResponse = await fetch(
      `${apiBaseUrl}/hotels/${encodeURIComponent(hotelId)}/staff/dashboard-summary`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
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
    return NextResponse.json(
      {
        message: 'Unable to retrieve the hotel dashboard summary. Please try again.',
      },
      { status: 502 },
    );
  }
}
