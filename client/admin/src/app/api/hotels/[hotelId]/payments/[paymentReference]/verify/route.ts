import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{
    hotelId: string;
    paymentReference: string;
  }>;
}

export async function PATCH(_request: Request, context: RouteContext) {
  try {
    const { hotelId, paymentReference } = await context.params;

    if (!hotelId?.trim() || !paymentReference?.trim()) {
      return NextResponse.json(
        {
          message: 'Hotel ID and payment reference are required.',
        },
        { status: 400 },
      );
    }

    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json(
        {
          message: 'Your session has expired. Please sign in again.',
        },
        { status: 401 },
      );
    }

    const apiBaseUrl = (process.env.API_BASE_URL || 'http://localhost:4000/api/v1').replace(
      /\/+$/,
      '',
    );

    const upstreamResponse = await fetch(
      `${apiBaseUrl}/hotels/${encodeURIComponent(hotelId)}/staff/payments/${encodeURIComponent(paymentReference)}/verify`,
      {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        cache: 'no-store',
      },
    );

    const responseBody = await upstreamResponse.text();

    return new NextResponse(responseBody, {
      status: upstreamResponse.status,
      headers: {
        'Content-Type': upstreamResponse.headers.get('content-type') || 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json(
      {
        message: 'Unable to verify this payment. Please try again.',
      },
      { status: 502 },
    );
  }
}
