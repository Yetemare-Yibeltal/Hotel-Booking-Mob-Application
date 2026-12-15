import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1';

type RouteContext = {
  params: Promise<{
    hotelId: string;
  }>;
};

async function proxyRequest(request: NextRequest, hotelId: string, method: 'GET' | 'POST') {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get('grace_access')?.value;

  if (!accessToken) {
    return NextResponse.json(
      { message: 'Authentication required. Please sign in again.' },
      { status: 401 },
    );
  }

  const query = new URL(request.url).search;
  const endpoint =
    `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}` + `/staff/housekeeping/tasks${query}`;

  try {
    const headers: HeadersInit = {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    };

    let body: string | undefined;

    if (method === 'POST') {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(await request.json());
    }

    const response = await fetch(endpoint, {
      method,
      headers,
      body,
      cache: 'no-store',
    });

    const responseText = await response.text();

    if (!responseText) {
      return new NextResponse(null, {
        status: response.status,
      });
    }

    try {
      return NextResponse.json(JSON.parse(responseText), {
        status: response.status,
      });
    } catch {
      return NextResponse.json({ message: responseText }, { status: response.status });
    }
  } catch {
    return NextResponse.json(
      { message: 'Unable to connect to the hotel booking API.' },
      { status: 502 },
    );
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { hotelId } = await context.params;
  return proxyRequest(request, hotelId, 'GET');
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { hotelId } = await context.params;
  return proxyRequest(request, hotelId, 'POST');
}
