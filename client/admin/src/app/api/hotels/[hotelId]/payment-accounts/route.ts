import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

type RouteContext = {
  params: Promise<{ hotelId: string }>;
};

async function forwardRequest(
  request: NextRequest,
  context: RouteContext,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
) {
  try {
    const { hotelId } = await context.params;

    if (!hotelId) {
      return NextResponse.json({ message: 'Hotel ID is required.' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication required.' }, { status: 401 });
    }

    const apiBaseUrl = (process.env.API_BASE_URL || 'http://localhost:4000/api/v1').replace(
      /\/+$/,
      '',
    );

    const accountId = request.nextUrl.searchParams.get('accountId');

    if ((method === 'PATCH' || method === 'DELETE') && !accountId) {
      return NextResponse.json({ message: 'Payment account ID is required.' }, { status: 400 });
    }

    const baseEndpoint = `${apiBaseUrl}/hotels/${encodeURIComponent(
      hotelId,
    )}/staff/payment-accounts`;

    const endpoint = accountId ? `${baseEndpoint}/${encodeURIComponent(accountId)}` : baseEndpoint;

    const headers: HeadersInit = {
      Authorization: `Bearer ${accessToken}`,
    };

    let body: string | undefined;

    if (method === 'POST' || method === 'PATCH') {
      body = await request.text();
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(endpoint, {
      method,
      headers,
      body,
      cache: 'no-store',
    });

    const responseBody = await response.text();

    return new NextResponse(responseBody || null, {
      status: response.status,
      headers: {
        'Content-Type': response.headers.get('content-type') || 'application/json',
      },
    });
  } catch {
    return NextResponse.json(
      { message: 'Unable to communicate with the payment accounts service.' },
      { status: 502 },
    );
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  return forwardRequest(request, context, 'GET');
}

export async function POST(request: NextRequest, context: RouteContext) {
  return forwardRequest(request, context, 'POST');
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return forwardRequest(request, context, 'PATCH');
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return forwardRequest(request, context, 'DELETE');
}
