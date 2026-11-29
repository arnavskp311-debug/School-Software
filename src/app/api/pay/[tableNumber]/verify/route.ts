import { NextRequest, NextResponse } from 'next/server';
import { markTablePaidAndFree, rejectUtr, getPaymentSession } from '@/lib/store';

export async function POST(
  req: NextRequest,
  { params }: { params: { tableNumber: string } }
) {
  try {
    const tableNumber = parseInt(params.tableNumber, 10);
    if (isNaN(tableNumber)) {
      return NextResponse.json({ success: false, error: 'Invalid table number' }, { status: 400 });
    }

    const body = await req.json();
    const { action, reason } = body;

    if (action === 'approve') {
      const ok = markTablePaidAndFree(tableNumber);
      return NextResponse.json({
        success: ok,
        message: `Payment approved for Table ${tableNumber}. Table marked free.`,
      });
    }

    if (action === 'reject') {
      const ok = rejectUtr(tableNumber, reason || 'Invalid UTR reference');
      const updatedSession = getPaymentSession(tableNumber);
      return NextResponse.json({
        success: ok,
        message: `UTR rejected for Table ${tableNumber}.`,
        data: updatedSession,
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid verification action' }, { status: 400 });
  } catch (error) {
    console.error('Error verifying UTR:', error);
    return NextResponse.json({ success: false, error: 'Failed to process verification' }, { status: 500 });
  }
}
