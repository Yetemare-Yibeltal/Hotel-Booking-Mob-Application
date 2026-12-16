import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
    refundId: string;
  }>;
}

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:4000/api/v1';

export async function PATCH(_request: NextRequest, context: RouteContext) {
  try {
    const { hotelId, refundId } = await context.params;
    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication required.' }, { status: 401 });
    }

    const response = await fetch(
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/refunds/${encodeURIComponent(refundId)}/process`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      },
    );

    const data = await response.json().catch(() => null);

    return NextResponse.json(data ?? { message: 'Unable to process refund.' }, {
      status: response.status,
    });
  } catch {
    return NextResponse.json({ message: 'Unable to connect to the booking API.' }, { status: 502 });
  }
}
