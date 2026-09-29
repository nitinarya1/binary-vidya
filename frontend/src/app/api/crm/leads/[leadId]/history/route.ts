import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../../lib/db';
import { Lead } from '../../../../../../lib/models';

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  { params }: { params: { leadId?: string; id?: string } }
) {
  try {
    await connectDB();
    const leadId = params.leadId || params.id;

    const lead: any = await Lead.findById(leadId)
      .select('name phone email course status callNotes createdAt updatedAt')
      .lean();

    if (!lead) {
      return NextResponse.json({ success: false, message: 'Lead not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      lead,
      history: lead.callNotes || [],
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
