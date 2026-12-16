import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = (process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1').replace(
  /\/$/,
  '',
);

type RouteContext = {
  params: Promise<{
    applicationId: string;
  }>;
};

export async function PATCH(_request: NextRequest, context: RouteContext) {
  try {
    const { applicationId } = await context.params;

    if (!applicationId) {
      return NextResponse.json({ message: 'Application ID is required.' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication required.' }, { status: 401 });
    }

    const response = await fetch(
      `${API_BASE_URL}/platform/admin/hotel-applications/${encodeURIComponent(applicationId)}/approve`,
      {
        method: 'PATCH',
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
      data = { message: responseText || 'Unexpected API response.' };
    }

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: 'Unable to approve the hotel application.' },
      { status: 500 },
    );
  }
}
