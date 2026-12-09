import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
    roomId: string;
  }>;
}

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1';

async function getAccessToken() {
  const cookieStore = await cookies();
  return cookieStore.get('grace_access')?.value;
}

async function parseBackendResponse(response: Response) {
  const responseText = await response.text();

  if (!responseText) return null;

  try {
    return JSON.parse(responseText);
  } catch {
    return {
      message: 'The backend returned an invalid response.',
    };
  }
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { hotelId, roomId } = await context.params;

    if (!hotelId || !roomId) {
      return NextResponse.json({ message: 'Hotel ID and room ID are required.' }, { status: 400 });
    }

    const accessToken = await getAccessToken();

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication is required.' }, { status: 401 });
    }

    const backendResponse = await fetch(
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/rooms/${encodeURIComponent(roomId)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      },
    );

    const responseData = await parseBackendResponse(backendResponse);

    return NextResponse.json(responseData, {
      status: backendResponse.status,
    });
  } catch (error) {
    console.error('Admin room details proxy error:', error);

    return NextResponse.json({ message: 'Unable to retrieve room details.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { hotelId, roomId } = await context.params;

    if (!hotelId || !roomId) {
      return NextResponse.json({ message: 'Hotel ID and room ID are required.' }, { status: 400 });
    }

    const accessToken = await getAccessToken();

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication is required.' }, { status: 401 });
    }

    const body: unknown = await request.json();

    const backendResponse = await fetch(
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/rooms/${encodeURIComponent(roomId)}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        cache: 'no-store',
      },
    );

    const responseData = await parseBackendResponse(backendResponse);

    return NextResponse.json(responseData, {
      status: backendResponse.status,
    });
  } catch (error) {
    console.error('Admin room update proxy error:', error);

    return NextResponse.json({ message: 'Unable to update the hotel room.' }, { status: 500 });
  }
}
