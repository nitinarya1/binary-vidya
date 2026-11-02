import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/db';
import { Lead } from '../../../../../lib/models';
import { requireCrmUser } from '../../../../../lib/crm-auth';

export const dynamic = 'force-dynamic';

export async function PUT(req: Request, { params }: { params: { leadId: string } }) {
  const auth = await requireCrmUser(req);
  if (auth instanceof NextResponse) return auth;

  try {
    await connectDB();
    const { leadId } = params;
    const body = await req.json();

    // Only plain lead fields may be edited: no Mongo operators, ids or audit fields.
    const PROTECTED = new Set(['_id', '__v', 'createdAt', 'updatedAt', 'history', 'activityLog']);
    const update: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(body || {})) {
      if (key.startsWith('$') || key.includes('.') || PROTECTED.has(key)) continue;
      // Reassigning goes through the Super Admin-only reassign route.
      if (!auth.isSuperAdmin && (key === 'assignedTo' || key === 'assignedAgentName')) continue;
      update[key] = value;
    }

    const updated = await Lead.findByIdAndUpdate(leadId, { $set: update }, { new: true, runValidators: true }).lean();
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Lead not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, lead: updated, message: 'Lead updated successfully' });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message || 'Failed to update lead' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { leadId: string } }) {
  const auth = await requireCrmUser(req, { superAdmin: true });
  if (auth instanceof NextResponse) return auth;

  try {
    await connectDB();
    const { leadId } = params;

    const deleted = await Lead.findByIdAndDelete(leadId);
    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Lead not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Lead deleted successfully' });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message || 'Failed to delete lead' }, { status: 500 });
  }
}
