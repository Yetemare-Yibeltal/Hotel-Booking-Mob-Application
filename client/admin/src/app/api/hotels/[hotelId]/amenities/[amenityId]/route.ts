import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
    amenityId: string;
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
    const { hotelId, amenityId } = await context.params;

    if (!hotelId || !amenityId) {
      return NextResponse.json(
        { message: 'Hotel ID and amenity ID are required.' },
        { status: 400 },
      );
    }

    const accessToken = await getAccessToken();

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication is required.' }, { status: 401 });
    }

    const backendResponse = await fetch(
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/amenities/${encodeURIComponent(amenityId)}`,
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
    console.error('Admin amenity retrieval proxy error:', error);

    return NextResponse.json({ message: 'Unable to retrieve the hotel amenity.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { hotelId, amenityId } = await context.params;

    if (!hotelId || !amenityId) {
      return NextResponse.json(
        { message: 'Hotel ID and amenity ID are required.' },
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
        { message: 'Amenity update information is required.' },
        { status: 400 },
      );
    }

    const backendResponse = await fetch(
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/amenities/${encodeURIComponent(amenityId)}`,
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
    console.error('Admin amenity update proxy error:', error);

    return NextResponse.json({ message: 'Unable to update the hotel amenity.' }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { hotelId, amenityId } = await context.params;

    if (!hotelId || !amenityId) {
      return NextResponse.json(
        { message: 'Hotel ID and amenity ID are required.' },
        { status: 400 },
      );
    }

    const accessToken = await getAccessToken();

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication is required.' }, { status: 401 });
    }

    const backendResponse = await fetch(
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/amenities/${encodeURIComponent(amenityId)}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      },
    );

    return forwardResponse(backendResponse);
  } catch (error) {
    console.error('Admin amenity removal proxy error:', error);

    return NextResponse.json({ message: 'Unable to remove the hotel amenity.' }, { status: 500 });
  }
}
