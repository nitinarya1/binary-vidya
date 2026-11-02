import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../../lib/db';
import { Lead } from '../../../../../../lib/models';
import { requireCrmUser } from '../../../../../../lib/crm-auth';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: Request,
  { params }: { params: { leadId: string } }
) {
  const auth = await requireCrmUser(req);
  if (auth instanceof NextResponse) return auth;

  try {
    await connectDB();
    const { leadId } = params;
    const body = await req.json();
    const { status, note, updatedByName } = body;

    const update: any = {
      status,
      statusUpdatedAt: new Date(),
      lastContactedAt: new Date(),
    };
    if (updatedByName) update.statusUpdatedByName = updatedByName;

    const noteEntry = note && String(note).trim()
      ? {
          agentId: body.agentId || 'agent',
          agentName: updatedByName || 'Agent',
          note: String(note).trim(),
          status,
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

    return NextResponse.json({ success: true, lead: updated, message: 'Status updated successfully' });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
