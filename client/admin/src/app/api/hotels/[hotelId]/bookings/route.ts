import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
  }>;
}

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1';

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { hotelId } = await context.params;

    if (!hotelId) {
      return NextResponse.json({ message: 'Hotel ID is required.' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication is required.' }, { status: 401 });
    }

    const queryString = request.nextUrl.searchParams.toString();

    const backendUrl =
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/bookings` +
      (queryString ? `?${queryString}` : '');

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
    console.error('Admin bookings proxy error:', error);

    return NextResponse.json({ message: 'Unable to retrieve hotel bookings.' }, { status: 500 });
  }
}
