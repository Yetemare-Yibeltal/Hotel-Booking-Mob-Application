import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
    reviewId: string;
  }>;
}

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:4000/api/v1';

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { hotelId, reviewId } = await context.params;

    if (!hotelId || !reviewId) {
      return NextResponse.json(
        { message: 'Hotel ID and review ID are required.' },
        { status: 400 },
      );
    }

    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication required.' }, { status: 401 });
    }

    const body = await request.text();

    const response = await fetch(
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/reviews/${encodeURIComponent(reviewId)}/visibility`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body,
        cache: 'no-store',
      },
    );

    const data = await response.json().catch(() => null);

    return NextResponse.json(data ?? { message: 'Unable to update review visibility.' }, {
      status: response.status,
    });
  } catch (error) {
    console.error('Review visibility proxy error:', error);

    return NextResponse.json({ message: 'Unable to connect to the booking API.' }, { status: 502 });
  }
}
