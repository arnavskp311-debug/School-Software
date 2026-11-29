import { NextRequest, NextResponse } from 'next/server';
import {
  getSettings,
  updateSettings,
  getStaff,
  addStaff,
  toggleStaffDuty,
  deleteStaff,
} from '@/lib/store';

export async function GET() {
  try {
    const settings = getSettings();
    const staff = getStaff();
    return NextResponse.json({ success: true, data: { settings, staff } });
  } catch (error) {
    console.error('Error fetching settings & staff:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch settings & staff' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, upiId, gstPercentage, address } = body;

    const updated = updateSettings({
      ...(name !== undefined && { name }),
      ...(upiId !== undefined && { upiId }),
      ...(gstPercentage !== undefined && { gstPercentage: Number(gstPercentage) }),
      ...(address !== undefined && { address }),
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating settings:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update settings' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'toggle_duty') {
      const { id } = body;
      const updated = toggleStaffDuty(id);
      if (!updated) {
        return NextResponse.json({ success: false, error: 'Staff member not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, data: updated });
    }

    if (action === 'add_staff') {
      const { name, role, phone, isOnDuty } = body;
      if (!name || !role) {
        return NextResponse.json({ success: false, error: 'Name and role are required' }, { status: 400 });
      }
      const newStaff = addStaff({
        name,
        role,
        phone: phone || '',
        isOnDuty: isOnDuty !== undefined ? Boolean(isOnDuty) : true,
      });
      return NextResponse.json({ success: true, data: newStaff }, { status: 201 });
    }

    if (action === 'delete_staff') {
      const { id } = body;
      const deleted = deleteStaff(id);
      return NextResponse.json({ success: deleted, message: deleted ? 'Deleted' : 'Not found' });
    }

    return NextResponse.json({ success: false, error: 'Invalid staff action' }, { status: 400 });
  } catch (error) {
    console.error('Error handling staff operation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to handle staff operation' },
      { status: 500 }
    );
  }
}
