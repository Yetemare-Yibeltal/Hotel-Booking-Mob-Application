import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
    bookingId: string;
  }>;
}

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1';

async function forwardResponse(backendResponse: Response): Promise<NextResponse> {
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
}

async function getAccessToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get('grace_access')?.value ?? null;
}

async function getRouteData(context: RouteContext) {
  const { hotelId, bookingId } = await context.params;

  if (!hotelId || !bookingId) {
    return null;
  }

  const accessToken = await getAccessToken();

  if (!accessToken) {
    return null;
  }

  const backendUrl =
    `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}` +
    `/staff/bookings/${encodeURIComponent(bookingId)}/room-assignments`;

  return { hotelId, bookingId, accessToken, backendUrl };
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const routeData = await getRouteData(context);

    if (!routeData) {
      return NextResponse.json(
        { message: 'Hotel, booking, or authentication information is missing.' },
        { status: 401 },
      );
    }

    const response = await fetch(routeData.backendUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${routeData.accessToken}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    return forwardResponse(response);
  } catch (error) {
    console.error('Room assignment retrieval proxy error:', error);

    return NextResponse.json({ message: 'Unable to retrieve room assignments.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const routeData = await getRouteData(context);

    if (!routeData) {
      return NextResponse.json(
        { message: 'Hotel, booking, or authentication information is missing.' },
        { status: 401 },
      );
    }

    const requestBody = await request.text();

    if (!requestBody) {
      return NextResponse.json(
        { message: 'Room assignment information is required.' },
        { status: 400 },
      );
    }

    const response = await fetch(routeData.backendUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${routeData.accessToken}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: requestBody,
      cache: 'no-store',
    });

    return forwardResponse(response);
  } catch (error) {
    console.error('Room assignment creation proxy error:', error);

    return NextResponse.json({ message: 'Unable to assign hotel rooms.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const routeData = await getRouteData(context);

    if (!routeData) {
      return NextResponse.json(
        { message: 'Hotel, booking, or authentication information is missing.' },
        { status: 401 },
      );
    }

    const requestBody = await request.text();

    const response = await fetch(`${routeData.backendUrl}/release`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${routeData.accessToken}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: requestBody || '{}',
      cache: 'no-store',
    });

    return forwardResponse(response);
  } catch (error) {
    console.error('Room assignment release proxy error:', error);

    return NextResponse.json(
      { message: 'Unable to release assigned hotel rooms.' },
      { status: 500 },
    );
  }
}
