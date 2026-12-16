import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = (process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1').replace(
  /\/+$/,
  '',
);

type RouteContext = {
  params: Promise<{
    hotelId: string;
  }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { hotelId } = await context.params;

    if (!hotelId) {
      return NextResponse.json({ message: 'Hotel ID is required.' }, { status: 400 });
    }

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
        {
          status: 400,
        },
      );
    }

    if (
      typeof body !== 'object' ||
      body === null ||
      !('status' in body) ||
      typeof body.status !== 'string'
    ) {
      return NextResponse.json({ message: 'A valid hotel status is required.' }, { status: 400 });
    }

    const response = await fetch(
      `${API_BASE_URL}/platform/admin/hotels/${encodeURIComponent(hotelId)}/status`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: body.status }),
        cache: 'no-store',
      },
    );

    const responseText = await response.text();

    let data: unknown;

    try {
      data = responseText ? JSON.parse(responseText) : null;
    } catch {
      data = { message: responseText || 'Unexpected API response.' };
    }

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: 'Unable to update hotel status. Please try again.' },
      { status: 502 },
    );
  }
}
