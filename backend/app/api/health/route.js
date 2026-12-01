import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'online',
    store: 'Morrow Editorial Commerce API',
    framework: 'Next.js App Router',
    database: 'SQLite (morrow.db)',
    timestamp: new Date().toISOString(),
  });
}
