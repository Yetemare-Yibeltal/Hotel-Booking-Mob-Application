import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
  }>;
}

async function forwardProfileRequest(
  request: Request,
  context: RouteContext,
  method: 'GET' | 'PATCH',
) {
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

    const headers: Record<string, string> = {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
    };

    let body: string | undefined;

    if (method === 'PATCH') {
      headers['Content-Type'] = 'application/json';
      body = await request.text();

      if (!body.trim()) {
        return NextResponse.json({ message: 'Profile update data is required.' }, { status: 400 });
      }
    }

    const upstreamResponse = await fetch(
      `${apiBaseUrl}/hotels/${encodeURIComponent(hotelId)}/staff/profile`,
      {
        method,
        headers,
        body,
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
      { message: 'Unable to process the hotel profile request. Please try again.' },
      { status: 502 },
    );
  }
}

export async function GET(request: Request, context: RouteContext) {
  return forwardProfileRequest(request, context, 'GET');
}

export async function PATCH(request: Request, context: RouteContext) {
  return forwardProfileRequest(request, context, 'PATCH');
}
