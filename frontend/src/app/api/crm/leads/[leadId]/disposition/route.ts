import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../../lib/db';
import { Lead } from '../../../../../../lib/models';
import { requireCrmUser } from '../../../../../../lib/crm-auth';

export const dynamic = 'force-dynamic';

export async function POST(
  req: Request,
  { params }: { params: { leadId?: string; id?: string } }
) {
  const auth = await requireCrmUser(req);
  if (auth instanceof NextResponse) return auth;

  try {
    await connectDB();
    const leadId = params.leadId || params.id;
    const body = await req.json();
    const { status, note, followUpAt, temperature } = body;

    const update: any = {
      statusUpdatedAt: new Date(),
      lastContactedAt: new Date(),
    };

    if (status) update.status = status;
    if (temperature) update.temperature = temperature;
    if (followUpAt) update.followUpAt = new Date(followUpAt);

    const noteEntry = note && String(note).trim()
      ? {
          agentId: body.agentId || 'agent',
          agentName: body.agentName || 'Agent',
          note: String(note).trim(),
          status: status || 'contacted',
          followUpAt: followUpAt ? new Date(followUpAt) : undefined,
          createdAt: new Date(),
        }
      : null;

    const updated = await Lead.findByIdAndUpdate(
      leadId,
      {
        $set: update,
        ...(noteEntry ? { $push: { callNotes: noteEntry } } : {}),
      },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ success: false, message: 'Lead not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, lead: updated, message: 'Disposition recorded successfully' });
  } catch (err: any) {
    console.error('[Disposition Direct DB Error]:', err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
