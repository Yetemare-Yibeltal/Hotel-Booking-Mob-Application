import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    success: true,
    service: 'grace-hotel-admin',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
}
