import { NextRequest, NextResponse } from 'next/server';
import { updateOrderStatus } from '@/lib/store';
import { OrderStatus } from '@/lib/types';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    const body = await req.json();
    const { status } = body;

    const validStatuses: OrderStatus[] = ['pending', 'preparing', 'served', 'paid'];
    if (!status || !validStatuses.includes(status)) {
      return NextResponse.json(
        { success: false, error: 'Valid status is required (pending, preparing, served, paid)' },
        { status: 400 }
      );
    }

    const updated = updateOrderStatus(id, status);
    if (!updated) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating order status:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update order status' },
      { status: 500 }
    );
  }
}
