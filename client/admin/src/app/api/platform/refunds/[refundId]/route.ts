import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1';

type RouteContext = {
  params: Promise<{
    refundId: string;
  }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { refundId } = await context.params;

    if (!refundId) {
      return NextResponse.json({ message: 'Refund ID is required.' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const response = await fetch(
      `${API_BASE_URL}/platform/admin/refunds/${encodeURIComponent(refundId)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: 'no-store',
      },
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    return NextResponse.json({ message: 'Unable to retrieve refund details.' }, { status: 500 });
  }
}
