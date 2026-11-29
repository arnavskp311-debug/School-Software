import { NextRequest, NextResponse } from 'next/server';
import { getUpiAccounts, addUpiAccount } from '@/lib/store';

export async function GET() {
  try {
    const accounts = getUpiAccounts();
    return NextResponse.json({ success: true, data: accounts });
  } catch (error) {
    console.error('Error fetching UPI accounts:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch UPI accounts' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { label, vpa, dailyLimit, isDefault } = body;

    if (!label || !vpa) {
      return NextResponse.json({ success: false, error: 'Label and UPI VPA are required' }, { status: 400 });
    }

    if (!vpa.includes('@')) {
      return NextResponse.json({ success: false, error: 'Invalid UPI VPA address (must include @)' }, { status: 400 });
    }

    const newAccount = addUpiAccount({
      label,
      vpa: vpa.trim(),
      dailyLimit: Number(dailyLimit) || 0,
      isDefault: Boolean(isDefault),
    });

    return NextResponse.json({ success: true, data: newAccount }, { status: 201 });
  } catch (error) {
    console.error('Error creating UPI account:', error);
    return NextResponse.json({ success: false, error: 'Failed to create UPI account' }, { status: 500 });
  }
}
