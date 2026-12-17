import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
    roomTypeId: string;
    imageId: string;
  }>;
}

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1';

export async function PATCH(_request: Request, context: RouteContext) {
  try {
    const { hotelId, roomTypeId, imageId } = await context.params;

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (
      !uuidPattern.test(hotelId) ||
      !uuidPattern.test(roomTypeId) ||
      !uuidPattern.test(imageId)
    ) {
      return NextResponse.json(
        { message: 'Valid hotel, room type and image IDs are required.' },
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
      `/staff/room-types/${encodeURIComponent(roomTypeId)}` +
      `/images/${encodeURIComponent(imageId)}/primary`;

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
    console.error('Room image primary selection proxy error:', error);

    return NextResponse.json({ message: 'Unable to set the primary room image.' }, { status: 500 });
  }
}
