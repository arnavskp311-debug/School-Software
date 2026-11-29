import { NextRequest, NextResponse } from 'next/server';
import { getFullBackupJson, createRollingDatabaseBackup, listRollingBackups } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const action = searchParams.get('action');

    if (action === 'list') {
      const backups = listRollingBackups();
      return NextResponse.json({ success: true, data: backups });
    }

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

export async function POST() {
  try {
    const backupFileName = await createRollingDatabaseBackup();
    const backups = listRollingBackups();
    return NextResponse.json({
      success: true,
      message: `Database backup snapshot created in data/backups/${backupFileName}`,
      data: {
        backupFileName,
        backups,
      },
    });
  } catch (err) {
    console.error('Failed to create rolling snapshot:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to create rolling snapshot' },
      { status: 500 }
    );
  }
}

