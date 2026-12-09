import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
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

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { hotelId } = await context.params;

    if (!hotelId) {
      return NextResponse.json({ message: 'Hotel ID is required.' }, { status: 400 });
    }

    const accessToken = await getAccessToken();

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication is required.' }, { status: 401 });
    }

    const queryString = request.nextUrl.searchParams.toString();

    const backendUrl =
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/room-types` +
      (queryString ? `?${queryString}` : '');

    const backendResponse = await fetch(backendUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    return forwardResponse(backendResponse);
  } catch (error) {
    console.error('Admin room types retrieval proxy error:', error);

    return NextResponse.json({ message: 'Unable to retrieve hotel room types.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { hotelId } = await context.params;

    if (!hotelId) {
      return NextResponse.json({ message: 'Hotel ID is required.' }, { status: 400 });
    }

    const accessToken = await getAccessToken();

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication is required.' }, { status: 401 });
    }

    const requestBody = await request.text();

    if (!requestBody) {
      return NextResponse.json({ message: 'Room type information is required.' }, { status: 400 });
    }

    const backendResponse = await fetch(
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/room-types`,
      {
        method: 'POST',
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
    console.error('Admin room type creation proxy error:', error);

    return NextResponse.json({ message: 'Unable to create the hotel room type.' }, { status: 500 });
  }
}
