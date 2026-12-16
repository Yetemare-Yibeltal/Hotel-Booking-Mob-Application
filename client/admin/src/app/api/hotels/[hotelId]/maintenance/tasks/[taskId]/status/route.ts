import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
    taskId: string;
  }>;
}

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1';

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { hotelId, taskId } = await context.params;

    if (!hotelId || !taskId) {
      return NextResponse.json({ message: 'Hotel ID and task ID are required.' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication is required.' }, { status: 401 });
    }

    const requestBody = await request.text();

    if (!requestBody) {
      return NextResponse.json(
        { message: 'Task status information is required.' },
        { status: 400 },
      );
    }

    const backendResponse = await fetch(
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/maintenance/tasks/${encodeURIComponent(taskId)}/status`,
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
  } catch (error) {
    console.error('Admin maintenance status proxy error:', error);

    return NextResponse.json(
      { message: 'Unable to update the maintenance task status.' },
      { status: 500 },
    );
  }
}
