import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

const API_URL = process.env.API_URL ?? 'http://localhost:4000/api/v1';

type RouteContext = {
  params: Promise<{
    paymentId: string;
  }>;
};

export async function GET(_request: NextRequest, { params }: RouteContext) {
  const { paymentId } = await params;

  const cookieStore = await cookies();
  const accessToken = cookieStore.get('grace_access')?.value;

  if (!accessToken) {
    return NextResponse.json({ message: 'Authentication required.' }, { status: 401 });
  }

  try {
    const response = await fetch(
      `${API_URL}/platform/admin/payments/${encodeURIComponent(paymentId)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      },
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: 'Unable to connect to the payments service.' },
      { status: 502 },
    );
  }
}
