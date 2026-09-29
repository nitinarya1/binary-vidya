import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/db';
import { Lead } from '../../../../../lib/models';

export const dynamic = 'force-dynamic';

export async function PUT(req: Request, { params }: { params: { leadId: string } }) {
  try {
    await connectDB();
    const { leadId } = params;
    const body = await req.json();

    const updated = await Lead.findByIdAndUpdate(leadId, { $set: body }, { new: true }).lean();
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Lead not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, lead: updated, message: 'Lead updated successfully' });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message || 'Failed to update lead' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { leadId: string } }) {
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
