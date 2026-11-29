import { NextRequest, NextResponse } from 'next/server';
import { updateUpiAccount, setDefaultUpiAccount, deleteUpiAccount } from '@/lib/store';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    const body = await req.json();

    if (body.action === 'set_default') {
      const ok = setDefaultUpiAccount(id);
      return NextResponse.json({ success: ok, message: 'Set as default UPI account' });
    }

    const updated = updateUpiAccount(id, body);
    if (!updated) {
      return NextResponse.json({ success: false, error: 'UPI account not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating UPI account:', error);
    return NextResponse.json({ success: false, error: 'Failed to update UPI account' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    const deleted = deleteUpiAccount(id);
    if (!deleted) {
      return NextResponse.json({ success: false, error: 'UPI account not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: 'UPI account deleted' });
  } catch (error) {
    console.error('Error deleting UPI account:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete UPI account' }, { status: 500 });
  }
}
