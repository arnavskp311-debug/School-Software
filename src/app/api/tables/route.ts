import { NextResponse } from 'next/server';
import { getTables } from '@/lib/store';

export async function GET() {
  try {
    const tables = getTables();
    return NextResponse.json({ success: true, data: tables });
  } catch (error) {
    console.error('Error fetching tables:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch tables' },
      { status: 500 }
    );
  }
}
