import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
  }>;
}

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:4000/api/v1';

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { hotelId } = await context.params;

    if (!hotelId) {
      return NextResponse.json({ message: 'Hotel ID is required.' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication required.' }, { status: 401 });
    }

    const response = await fetch(
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/reviews`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      },
    );

    const data = await response.json().catch(() => null);

    return NextResponse.json(data ?? { message: 'Unable to retrieve hotel reviews.' }, {
      status: response.status,
    });
  } catch (error) {
    console.error('Admin reviews retrieval proxy error:', error);

    return NextResponse.json({ message: 'Unable to connect to the booking API.' }, { status: 502 });
  }
}
