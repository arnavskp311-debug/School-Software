import { NextRequest, NextResponse } from 'next/server';
import { getPaymentSession, submitUtr } from '@/lib/store';

export async function GET(
  _req: NextRequest,
  { params }: { params: { tableNumber: string } }
) {
  try {
    const tableNumber = parseInt(params.tableNumber, 10);
    if (isNaN(tableNumber)) {
      return NextResponse.json({ success: false, error: 'Invalid table number' }, { status: 400 });
    }

    const session = getPaymentSession(tableNumber);
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'No active orders or bill found for this table' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: session });
  } catch (error) {
    console.error('Error fetching payment session:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch payment session' }, { status: 500 });
  }
}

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
    const { action, utrNumber } = body;

    if (action === 'submit_utr') {
      if (!utrNumber) {
        return NextResponse.json({ success: false, error: 'UTR number is required' }, { status: 400 });
      }

      const result = submitUtr(tableNumber, utrNumber);
      if (!result.success) {
        return NextResponse.json({ success: false, error: result.error }, { status: 400 });
      }

      const updatedSession = getPaymentSession(tableNumber);
      return NextResponse.json({ success: true, data: updatedSession });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Error submitting UTR:', error);
    return NextResponse.json({ success: false, error: 'Failed to submit UTR' }, { status: 500 });
  }
}
