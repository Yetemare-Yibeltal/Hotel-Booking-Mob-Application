import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
    roomTypeId: string;
  }>;
}

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1';

async function getAccessToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get('grace_access')?.value ?? null;
}

async function forwardResponse(response: Response): Promise<NextResponse> {
  const responseText = await response.text();

  let responseData: unknown;

  try {
    responseData = responseText ? JSON.parse(responseText) : null;
  } catch {
    responseData = {
      message: 'The backend returned an invalid response.',
    };
  }

  return NextResponse.json(responseData, {
    status: response.status,
  });
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { hotelId, roomTypeId } = await context.params;

    if (!hotelId || !roomTypeId) {
      return NextResponse.json(
        { message: 'Hotel ID and room type ID are required.' },
        { status: 400 },
      );
    }

    const accessToken = await getAccessToken();

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication is required.' }, { status: 401 });
    }

    const backendResponse = await fetch(
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/room-types/${encodeURIComponent(roomTypeId)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      },
    );

    return forwardResponse(backendResponse);
  } catch (error) {
    console.error('Admin room type retrieval proxy error:', error);

    return NextResponse.json({ message: 'Unable to retrieve the room type.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { hotelId, roomTypeId } = await context.params;

    if (!hotelId || !roomTypeId) {
      return NextResponse.json(
        { message: 'Hotel ID and room type ID are required.' },
        { status: 400 },
      );
    }

    const accessToken = await getAccessToken();

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication is required.' }, { status: 401 });
    }

    const requestBody = await request.text();

    if (!requestBody) {
      return NextResponse.json(
        { message: 'Room type update information is required.' },
        { status: 400 },
      );
    }

    const backendResponse = await fetch(
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/room-types/${encodeURIComponent(roomTypeId)}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: requestBody,
        cache: 'no-store',
      },
    );

    return forwardResponse(backendResponse);
  } catch (error) {
    console.error('Admin room type update proxy error:', error);

    return NextResponse.json({ message: 'Unable to update the room type.' }, { status: 500 });
  }
}
