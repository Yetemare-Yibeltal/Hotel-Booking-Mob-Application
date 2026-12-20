import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
    bookingId: string;
  }>;
}

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1';

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { hotelId, bookingId } = await context.params;

    if (!hotelId || !bookingId) {
      return NextResponse.json(
        { message: 'Hotel ID and booking ID are required.' },
        { status: 400 },
      );
    }

    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication is required.' }, { status: 401 });
    }

    const backendUrl =
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}` +
      `/staff/bookings/${encodeURIComponent(bookingId)}`;

    const backendResponse = await fetch(backendUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    const responseText = await backendResponse.text();

    let responseData: unknown;

    try {
      responseData = responseText ? JSON.parse(responseText) : null;
    } catch {
      responseData = {
        message: 'The backend returned an invalid response.',
      };
    }

    return NextResponse.json(responseData, {
      status: backendResponse.status,
    });
  } catch (error) {
    console.error('Admin booking detail proxy error:', error);

    return NextResponse.json({ message: 'Unable to retrieve this reservation.' }, { status: 500 });
  }
}
