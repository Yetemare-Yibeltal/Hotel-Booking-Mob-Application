import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
  }>;
}

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1';

async function forwardResponse(backendResponse: Response): Promise<NextResponse> {
  const responseText = await backendResponse.text();

  let responseData: unknown;

  try {
    responseData = responseText ? JSON.parse(responseText) : null;
  } catch {
    responseData = { message: 'The backend returned an invalid response.' };
  }

  return NextResponse.json(responseData, {
    status: backendResponse.status,
  });
}

async function getAccessToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get('grace_access')?.value ?? null;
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
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/maintenance/tasks` +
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
    console.error('Admin maintenance tasks retrieval proxy error:', error);

    return NextResponse.json({ message: 'Unable to retrieve maintenance tasks.' }, { status: 500 });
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
      return NextResponse.json(
        { message: 'Maintenance task information is required.' },
        { status: 400 },
      );
    }

    const backendResponse = await fetch(
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/maintenance/tasks`,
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
    console.error('Admin maintenance task creation proxy error:', error);

    return NextResponse.json(
      { message: 'Unable to create the maintenance task.' },
      { status: 500 },
    );
  }
}
