import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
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

    const responseData = await parseBackendResponse(backendResponse);

    return NextResponse.json(responseData, {
      status: backendResponse.status,
    });
  } catch (error) {
    console.error('Admin room types proxy error:', error);

    return NextResponse.json({ message: 'Unable to retrieve hotel room types.' }, { status: 500 });
  }
}
