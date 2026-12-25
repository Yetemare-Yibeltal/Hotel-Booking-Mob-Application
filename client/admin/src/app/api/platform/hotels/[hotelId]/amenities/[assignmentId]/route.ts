import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

type RouteContext = {
  params: Promise<{ hotelId: string; assignmentId: string }>;
};

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:4000/api/v1';

async function proxy(request: NextRequest, context: RouteContext, method: 'PATCH' | 'DELETE') {
  const { hotelId, assignmentId } = await context.params;
  const cookieStore = await cookies();
  const token = cookieStore.get('grace_access')?.value;

  if (!token) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const body = method === 'PATCH' ? await request.json() : undefined;

  try {
    const response = await fetch(
      `${API_BASE_URL}/platform/admin/hotels/${encodeURIComponent(hotelId)}/amenities/${encodeURIComponent(assignmentId)}`,
      {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        cache: 'no-store',
      },
    );

    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ message: 'Unable to connect to the API server.' }, { status: 502 });
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return proxy(request, context, 'PATCH');
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return proxy(request, context, 'DELETE');
}
