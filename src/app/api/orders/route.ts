import { NextRequest, NextResponse } from 'next/server';
import { getOrders, createOrder } from '@/lib/store';
import { OrderStatus } from '@/lib/types';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const tableParam = searchParams.get('table');
    const statusParam = searchParams.get('status') as OrderStatus | null;

    const tableFilter = tableParam ? parseInt(tableParam, 10) : undefined;
    const orders = getOrders(statusParam || undefined, tableFilter);

    return NextResponse.json({ success: true, data: orders });
  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch orders' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { tableNumber, items, cookingInstructions } = body;

    if (!tableNumber || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Table number and non-empty items are required' },
        { status: 400 }
      );
    }

    const newOrder = createOrder({
      tableNumber: Number(tableNumber),
      items,
      cookingInstructions: cookingInstructions || '',
    });

    return NextResponse.json({ success: true, data: newOrder }, { status: 201 });
  } catch (error) {
    console.error('Error creating order:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create order' },
      { status: 500 }
    );
  }
}
