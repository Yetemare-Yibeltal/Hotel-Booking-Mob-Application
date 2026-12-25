import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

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

    const apiBaseUrl = (process.env.API_BASE_URL || 'http://localhost:4000/api/v1').replace(
      /\/+$/,
      '',
    );

    const upstreamResponse = await fetch(
      `${apiBaseUrl}/platform/admin/hotels/${encodeURIComponent(hotelId)}`,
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
      { message: 'Unable to retrieve hotel details. Please try again.' },
      { status: 502 },
    );
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { hotelId } = await context.params;
    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

      return NextResponse.json(
        { message: 'Your session has expired. Please sign in again.' },
        { status: 401 },
      );
    }

    const payload = await request.json();
    const apiBaseUrl = (process.env.API_BASE_URL || 'http://localhost:4000/api/v1').replace(
      /\/+$/,
      '',
    );

    const upstreamResponse = await fetch(
      ,
      {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: ,
        },
        body: JSON.stringify(payload),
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
      { message: 'Unable to update hotel details. Please try again.' },
      { status: 502 },
    );
  }
}

