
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
      return NextResponse.json(
        { message: 'Authentication is required.' },
        { status: 401 },
      );
    }

    const backendUrl =
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}` +
      `/staff/room-types/${encodeURIComponent(roomTypeId)}/images`;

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
    console.error('Room image retrieval proxy error:', error);

    return NextResponse.json(
      { message: 'Unable to retrieve room images.' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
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
      return NextResponse.json(
        { message: 'Authentication is required.' },
        { status: 401 },
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: 'An image file is required.' },
        { status: 400 },
      );
    }

    if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { message: 'Image size must be greater than 0 and must not exceed 5 MB.' },
        { status: 413 },
      );
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/avif',
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { message: 'Only JPEG, PNG, WebP and AVIF images are allowed.' },
        { status: 400 },
      );
    }

    const altText = formData.get('altText');

    if (altText !== null && typeof altText !== 'string') {
      return NextResponse.json(
        { message: 'Invalid image alt text.' },
        { status: 400 },
      );
    }

    if (typeof altText === 'string' && altText.trim().length > 300) {
      return NextResponse.json(
        { message: 'Image alt text cannot exceed 300 characters.' },
        { status: 400 },
      );
    }

    const sanitizedFormData = new FormData();
    sanitizedFormData.append('file', file, file.name);

    if (typeof altText === 'string') {
      sanitizedFormData.append('altText', altText.trim());
    }

    const backendUrl =
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}` +
      `/staff/room-types/${encodeURIComponent(roomTypeId)}/images`;

    const backendResponse = await fetch(backendUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
      body: sanitizedFormData,
      cache: 'no-store',
    });

    return forwardResponse(backendResponse);
  } catch (error) {
    console.error('Room image upload proxy error:', error);

    return NextResponse.json(
      { message: 'Unable to upload the room image.' },
      { status: 500 },
    );
  }
}
