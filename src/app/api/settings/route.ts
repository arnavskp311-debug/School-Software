import { NextRequest, NextResponse } from 'next/server';
import {
  getSettings,
  updateSettings,
  getStaff,
  addStaff,
  toggleStaffDuty,
  deleteStaff,
  verifyAdminPin,
} from '@/lib/store';

export async function GET() {
  try {
    const settings = getSettings();
    const staff = getStaff();
    // Do not leak raw pin to client in standard GET
    const safeSettings = {
      ...settings,
      hasAdminPin: Boolean(settings.adminPin),
      adminPin: undefined,
    };
    return NextResponse.json({ success: true, data: { settings: safeSettings, staff } });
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
    const { name, upiId, gstPercentage, address, adminPin } = body;

    const updated = updateSettings({
      ...(name !== undefined && { name }),
      ...(upiId !== undefined && { upiId }),
      ...(gstPercentage !== undefined && { gstPercentage: Number(gstPercentage) }),
      ...(address !== undefined && { address }),
      ...(adminPin !== undefined && adminPin.trim() && { adminPin: adminPin.trim() }),
    });

    const safeSettings = {
      ...updated,
      hasAdminPin: true,
      adminPin: undefined,
    };

    return NextResponse.json({ success: true, data: safeSettings });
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

    if (action === 'verify_pin') {
      const { pin } = body;
      const isValid = verifyAdminPin(String(pin || ''));
      return NextResponse.json({ success: isValid });
    }

    if (action === 'update_pin') {
      const { currentPin, newPin } = body;
      if (!verifyAdminPin(String(currentPin || ''))) {
        return NextResponse.json({ success: false, error: 'Current PIN is incorrect' }, { status: 401 });
      }
      if (!newPin || String(newPin).length !== 4) {
        return NextResponse.json({ success: false, error: 'New PIN must be exactly 4 digits' }, { status: 400 });
      }
      updateSettings({ adminPin: String(newPin) });
      return NextResponse.json({ success: true, message: 'PIN updated successfully' });
    }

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

    return NextResponse.json({ success: false, error: 'Invalid operation' }, { status: 400 });
  } catch (error) {
    console.error('Error handling settings/staff operation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to handle operation' },
      { status: 500 }
    );
  }
}
