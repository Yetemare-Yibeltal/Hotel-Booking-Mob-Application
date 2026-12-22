import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = (process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1').replace(
  /\/+$/,
  '',
);

type RouteContext = {
  params: Promise<{
    hotelId: string;
    membershipId: string;
  }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { hotelId, membershipId } = await context.params;
    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json(
        { message: 'Your session has expired. Please sign in again.' },
        { status: 401 },
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: 'A valid JSON request body is required.' },
        { status: 400 },
      );
    }

    if (
      typeof body !== 'object' ||
      body === null ||
      !('isActive' in body) ||
      typeof body.isActive !== 'boolean'
    ) {
      return NextResponse.json(
        { message: 'A valid membership status is required.' },
        { status: 400 },
      );
    }

    const response = await fetch(
      `${API_BASE_URL}/platform/admin/hotels/${encodeURIComponent(hotelId)}/staff/${encodeURIComponent(membershipId)}/status`,
      {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ isActive: body.isActive }),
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
    return NextResponse.json(
      { message: 'Unable to update hotel staff membership.' },
      { status: 502 },
    );
  }
}
