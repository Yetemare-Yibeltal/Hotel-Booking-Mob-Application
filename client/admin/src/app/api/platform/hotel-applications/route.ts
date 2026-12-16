import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:4000/api/v1';

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get('grace_access')?.value;

    if (!accessToken) {
      return NextResponse.json({ message: 'Authentication required.' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const query = new URLSearchParams();

    for (const key of ['page', 'limit', 'q', 'status']) {
      const value = searchParams.get(key);

      if (value !== null && value.trim() !== '') {
        query.set(key, value);
      }
    }

    const queryString = query.toString();
    const endpoint = `${API_BASE_URL}/platform/admin/hotel-applications${
      queryString ? `?${queryString}` : ''
    }`;

    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    const data = await response.json().catch(() => ({
      message: 'Unable to read the API response.',
    }));

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    return NextResponse.json({ message: 'Unable to load hotel applications.' }, { status: 500 });
  }
}
