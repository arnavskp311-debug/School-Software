import { NextResponse } from 'next/server';
import { getSalesReportCsv } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const csvContent = getSalesReportCsv();
    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `hotel-annpurna-sales-report-${dateStr}.csv`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error('Sales report error:', err);
    return NextResponse.json({ success: false, error: 'Failed to generate sales report' }, { status: 500 });
  }
}
