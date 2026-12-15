import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1';

type RouteContext = {
  params: Promise<{
    hotelId: string;
    taskId: string;
  }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { hotelId, taskId } = await context.params;

  const cookieStore = await cookies();
  const accessToken = cookieStore.get('grace_access')?.value;

  if (!accessToken) {
    return NextResponse.json(
      { message: 'Authentication required. Please sign in again.' },
      { status: 401 },
    );
  }

  let body: { assignedToUserId?: string | null };

  try {
    body = await request.json();

    if (
      !Object.prototype.hasOwnProperty.call(body, 'assignedToUserId') ||
      (body.assignedToUserId !== null &&
        (typeof body.assignedToUserId !== 'string' || !body.assignedToUserId.trim()))
    ) {
      return NextResponse.json(
        {
          message: 'assignedToUserId must be a valid employee UUID or null.',
        },
        { status: 400 },
      );
    }
  } catch {
    return NextResponse.json(
      { message: 'A valid JSON request body is required.' },
      { status: 400 },
    );
  }

  const endpoint =
    `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}` +
    `/staff/housekeeping/tasks/${encodeURIComponent(taskId)}/assignment`;

  try {
    const response = await fetch(endpoint, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    const responseText = await response.text();

    if (!responseText) {
      return new NextResponse(null, {
        status: response.status,
      });
    }

    try {
      return NextResponse.json(JSON.parse(responseText), {
        status: response.status,
      });
    } catch {
      return NextResponse.json({ message: responseText }, { status: response.status });
    }
  } catch {
    return NextResponse.json(
      { message: 'Unable to connect to the hotel booking API.' },
      { status: 502 },
    );
  }
}
