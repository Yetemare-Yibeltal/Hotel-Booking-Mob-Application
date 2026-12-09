import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
    roomTypeId: string;
    action: string;
  }>;
}

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1';

export async function PATCH(_request: NextRequest, context: RouteContext) {
  try {
    const { hotelId, roomTypeId, action } = await context.params;

    if (!hotelId || !roomTypeId) {
      return NextResponse.json(
        { message: 'Hotel ID and room type ID are required.' },
        { status: 400 },
      );
    }

    if (action !== 'activate' && action !== 'deactivate') {
      return NextResponse.json({ message: 'Unsupported room type action.' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication is required.' }, { status: 401 });
    }

    const backendUrl =
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}` +
      `/staff/room-types/${encodeURIComponent(roomTypeId)}/${action}`;

    const backendResponse = await fetch(backendUrl, {
      method: 'PATCH',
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
    console.error('Admin room type status proxy error:', error);

    return NextResponse.json(
      { message: 'Unable to change the room type status.' },
      { status: 500 },
    );
  }
}
