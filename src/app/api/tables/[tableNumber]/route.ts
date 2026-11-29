import { NextRequest, NextResponse } from 'next/server';
import {
  getTable,
  getTableOrders,
  callWaiter,
  dismissWaiter,
  requestBill,
  generateBillData,
  markTablePaidAndFree,
} from '@/lib/store';

export async function GET(
  _req: NextRequest,
  { params }: { params: { tableNumber: string } }
) {
  try {
    const tableNumber = parseInt(params.tableNumber, 10);
    if (isNaN(tableNumber)) {
      return NextResponse.json({ success: false, error: 'Invalid table number' }, { status: 400 });
    }

    const table = getTable(tableNumber);
    if (!table) {
      return NextResponse.json({ success: false, error: 'Table not found' }, { status: 404 });
    }

    const orders = getTableOrders(tableNumber, false);

    return NextResponse.json({
      success: true,
      data: {
        table,
        orders,
      },
    });
  } catch (error) {
    console.error('Error fetching table details:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch table details' },
      { status: 500 }
    );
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
    const { action, discountPercentage } = body;

    switch (action) {
      case 'call_waiter': {
        const table = callWaiter(tableNumber);
        return NextResponse.json({ success: true, message: 'Waiter called', data: table });
      }

      case 'dismiss_waiter': {
        const table = dismissWaiter(tableNumber);
        return NextResponse.json({ success: true, message: 'Waiter alert dismissed', data: table });
      }

      case 'request_bill': {
        const table = requestBill(tableNumber);
        return NextResponse.json({ success: true, message: 'Bill requested', data: table });
      }

      case 'generate_bill': {
        const bill = generateBillData(tableNumber, discountPercentage || 0);
        if (!bill) {
          return NextResponse.json(
            { success: false, error: 'No active orders found for this table' },
            { status: 400 }
          );
        }
        return NextResponse.json({ success: true, data: bill });
      }

      case 'pay_and_free': {
        markTablePaidAndFree(tableNumber);
        const table = getTable(tableNumber);
        return NextResponse.json({
          success: true,
          message: `Table ${tableNumber} marked paid and is now available`,
          data: table,
        });
      }

      default:
        return NextResponse.json(
          {
            success: false,
            error:
              'Invalid action. Supported: call_waiter, dismiss_waiter, request_bill, generate_bill, pay_and_free',
          },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Error processing table action:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process table action' },
      { status: 500 }
    );
  }
}
