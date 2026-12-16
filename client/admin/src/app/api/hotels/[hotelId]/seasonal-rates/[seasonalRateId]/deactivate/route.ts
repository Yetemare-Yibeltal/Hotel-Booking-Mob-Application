import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{ hotelId: string; seasonalRateId: string }>;
}

const API_BASE_URL = (process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1').replace(/\/+$/, '');

export async function PATCH(_request: Request, context: RouteContext) {
  try {
    const { hotelId, seasonalRateId } = await context.params;
    if (!hotelId || !seasonalRateId) {
      return NextResponse.json({ message: 'Hotel and seasonal rate IDs are required.' }, { status: 400 });
    }

    const store = await cookies();
    const token = store.get('grace_access')?.value;
    if (!token) return NextResponse.json({ message: 'Authentication is required.' }, { status: 401 });

    const response = await fetch(
      `${API_BASE_URL}/hotels/${encodeURIComponent(hotelId)}/staff/seasonal-rates/${encodeURIComponent(seasonalRateId)}/deactivate`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        cache: 'no-store',
      },
    );

    const text = await response.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { message: 'The backend returned an invalid response.' };
    }
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('Seasonal rate deactivation proxy error:', error);
    return NextResponse.json({ message: 'Unable to deactivate seasonal rate.' }, { status: 502 });
  }
}
