import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/db';
import { Lead } from '../../../../../lib/models';
import { requireCrmUser } from '../../../../../lib/crm-auth';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request) {
  const auth = await requireCrmUser(req);
  if (auth instanceof NextResponse) return auth;

  try {
    await connectDB();
    const body = await req.json();
    const { leadIds, status, note, updatedByName } = body;

    if (!Array.isArray(leadIds) || leadIds.length === 0 || !status) {
      return NextResponse.json({ success: false, message: 'leadIds and status are required.' }, { status: 400 });
    }

    const noteEntry = {
      agentId: body.agentId || 'agent',
      agentName: updatedByName || 'Agent',
      note: note?.trim() || `Bulk updated status to ${status}`,
      status,
      createdAt: new Date(),
    };

    await Lead.updateMany(
      { _id: { $in: leadIds } },
      {
        $set: {
          status,
          statusUpdatedAt: new Date(),
          lastContactedAt: new Date(),
        },
        $push: { callNotes: noteEntry },
      }
    );

    return NextResponse.json({ success: true, message: `Successfully updated status to ${status} for ${leadIds.length} leads.` });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
