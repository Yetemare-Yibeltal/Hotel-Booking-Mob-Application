import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{ hotelId: string }>;
}

const API_BASE_URL = (process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1').replace(/\/+$/, '');

async function forward(response: Response) {
  const text = await response.text();
  let data: unknown = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: 'The backend returned an invalid response.' };
  }

  return NextResponse.json(data, { status: response.status });
}

async function getToken() {
  const store = await cookies();
  return store.get('grace_access')?.value ?? null;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { hotelId } = await context.params;
    if (!hotelId) return NextResponse.json({ message: 'Hotel ID is required.' }, { status: 400 });

    const token = await getToken();
    if (!token) return NextResponse.json({ message: 'Authentication is required.' }, { status: 401 });

    const response = await fetch(
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/seasonal-rates`,
      { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, cache: 'no-store' },
    );
    return forward(response);
  } catch (error) {
    console.error('Seasonal rates retrieval proxy error:', error);
    return NextResponse.json({ message: 'Unable to retrieve seasonal rates.' }, { status: 502 });
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { hotelId } = await context.params;
    if (!hotelId) return NextResponse.json({ message: 'Hotel ID is required.' }, { status: 400 });

    const token = await getToken();
    if (!token) return NextResponse.json({ message: 'Authentication is required.' }, { status: 401 });

    const body = await request.text();
    if (!body) return NextResponse.json({ message: 'Seasonal rate information is required.' }, { status: 400 });

    const response = await fetch(
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/seasonal-rates`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body,
        cache: 'no-store',
      },
    );
    return forward(response);
  } catch (error) {
    console.error('Seasonal rate creation proxy error:', error);
    return NextResponse.json({ message: 'Unable to create seasonal rate.' }, { status: 502 });
  }
}
