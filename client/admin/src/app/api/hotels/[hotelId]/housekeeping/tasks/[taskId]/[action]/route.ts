import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1';

const ALLOWED_ACTIONS = ['start', 'complete', 'cancel'] as const;

type TaskAction = (typeof ALLOWED_ACTIONS)[number];

type RouteContext = {
  params: Promise<{
    hotelId: string;
    taskId: string;
    action: string;
  }>;
};

export async function POST(_request: NextRequest, context: RouteContext) {
  const { hotelId, taskId, action } = await context.params;

  if (!ALLOWED_ACTIONS.includes(action as TaskAction)) {
    return NextResponse.json({ message: 'Unsupported housekeeping task action.' }, { status: 404 });
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get('grace_access')?.value;

  if (!accessToken) {
    return NextResponse.json(
      { message: 'Authentication required. Please sign in again.' },
      { status: 401 },
    );
  }

  const endpoint =
    `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}` +
    `/staff/housekeeping/tasks/${encodeURIComponent(taskId)}` +
    `/${action}`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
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
