import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = (process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1').replace(
  /\/+$/,
  '',
);

type RouteContext = {
  params: Promise<{ hotelId: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { hotelId } = await context.params;
    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json(
        { message: 'Your session has expired. Please sign in again.' },
        { status: 401 },
      );
    }

    const query = request.nextUrl.searchParams.toString();

    const response = await fetch(
      `${API_BASE_URL}/platform/admin/hotels/${encodeURIComponent(hotelId)}/staff/users${query ? `?${query}` : ''}`,
      {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        cache: 'no-store',
      },
    );

    const responseBody = await response.text();

    return new NextResponse(responseBody, {
      status: response.status,
      headers: {
        'Content-Type': response.headers.get('content-type') || 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json({ message: 'Unable to search users.' }, { status: 502 });
  }
}
