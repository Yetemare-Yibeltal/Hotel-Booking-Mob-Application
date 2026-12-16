import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1';

type RouteContext = {
  params: Promise<{
    applicationId: string;
  }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { applicationId } = await context.params;

    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication required.' }, { status: 401 });
    }

    const response = await fetch(
      `${API_BASE_URL}/platform/admin/hotel-applications/${encodeURIComponent(applicationId)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      },
    );

    const data = await response.json().catch(() => ({
      message: 'Unable to read the API response.',
    }));

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: 'Unable to load hotel application details.' },
      { status: 500 },
    );
  }
}
