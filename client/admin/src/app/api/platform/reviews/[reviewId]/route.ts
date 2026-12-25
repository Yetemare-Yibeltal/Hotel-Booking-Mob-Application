import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

type RouteContext = {
  params: Promise<{ reviewId: string }>;
};

async function getAccessToken() {
  const cookieStore = await cookies();
  return cookieStore.get('grace_access')?.value;
}

function getApiBaseUrl() {
  return (process.env.API_BASE_URL || 'http://localhost:4000/api/v1').replace(/\/+$/, '');
}

async function proxyRequest(
  endpoint: string,
  accessToken: string,
  method: 'GET' | 'PATCH',
  body?: unknown,
) {
  const upstreamResponse = await fetch(endpoint, {
    method,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: 'no-store',
  });

  const responseBody = await upstreamResponse.text();

  return new NextResponse(responseBody, {
    status: upstreamResponse.status,
    headers: {
      'Content-Type': upstreamResponse.headers.get('content-type') || 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const accessToken = await getAccessToken();

    if (!accessToken) {
      return NextResponse.json(
        { message: 'Your session has expired. Please sign in again.' },
        { status: 401 },
      );
    }

    const { reviewId } = await context.params;

    return proxyRequest(
      `${getApiBaseUrl()}/platform/admin/reviews/${encodeURIComponent(reviewId)}`,
      accessToken,
      'GET',
    );
  } catch {
    return NextResponse.json({ message: 'Unable to retrieve review details.' }, { status: 502 });
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const accessToken = await getAccessToken();

    if (!accessToken) {
      return NextResponse.json(
        { message: 'Your session has expired. Please sign in again.' },
        { status: 401 },
      );
    }

    const { reviewId } = await context.params;
    const body = await request.json();

    if (typeof body.isVisible !== 'boolean') {
      return NextResponse.json({ message: 'isVisible must be a boolean.' }, { status: 400 });
    }

    return proxyRequest(
      `${getApiBaseUrl()}/platform/admin/reviews/${encodeURIComponent(reviewId)}/visibility`,
      accessToken,
      'PATCH',
      { isVisible: body.isVisible },
    );
  } catch {
    return NextResponse.json({ message: 'Unable to update review visibility.' }, { status: 502 });
  }
}
