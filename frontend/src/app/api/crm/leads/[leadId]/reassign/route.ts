import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../../lib/db';
import { Lead } from '../../../../../../lib/models';
import { requireCrmUser } from '../../../../../../lib/crm-auth';

export const dynamic = 'force-dynamic';

export async function POST(
  req: Request,
  { params }: { params: { leadId?: string; id?: string } }
) {
  const auth = await requireCrmUser(req, { superAdmin: true });
  if (auth instanceof NextResponse) return auth;

  try {
    await connectDB();
    const leadId = params.leadId || params.id;
    const body = await req.json();
    const { agentId, agentName } = body;

    const updated = await Lead.findByIdAndUpdate(
      leadId,
      {
        $set: {
          assignedTo: agentId,
          assignedAgentName: agentName,
          statusUpdatedAt: new Date(),
        },
        $push: {
          callNotes: {
            agentId: agentId || 'agent',
            agentName: agentName || 'Agent',
            note: `Reassigned to ${agentName || 'Agent'}`,
            status: 'contacted',
            createdAt: new Date(),
          },
        },
      },
      { new: true }
    ).lean();

    return NextResponse.json({ success: true, lead: updated, message: `Reassigned to ${agentName}` });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
