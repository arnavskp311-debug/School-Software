import { NextResponse } from 'next/server';
import { getFullBackupJson } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const backupData = getFullBackupJson();
    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `hotel-annpurna-backup-${dateStr}.json`;

    return new NextResponse(JSON.stringify(backupData, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error('Backup error:', err);
    return NextResponse.json({ success: false, error: 'Failed to generate backup' }, { status: 500 });
  }
}
