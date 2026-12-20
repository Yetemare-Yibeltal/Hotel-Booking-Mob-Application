import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1';

type RouteContext = {
  params: Promise<{
    hotelId: string;
    taskId: string;
  }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { hotelId, taskId } = await context.params;

    const accessToken = request.cookies.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication required.' }, { status: 401 });
    }

    const response = await fetch(
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/maintenance/tasks/${encodeURIComponent(taskId)}/events`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      },
    );

    const responseText = await response.text();

    let data: unknown;

    try {
      data = responseText ? JSON.parse(responseText) : null;
    } catch {
      data = { message: 'Invalid response from the maintenance service.' };
    }

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: 'Unable to retrieve maintenance task history.' },
      { status: 500 },
    );
  }
}
