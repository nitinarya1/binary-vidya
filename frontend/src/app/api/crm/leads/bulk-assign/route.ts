import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/db';
import { Lead } from '../../../../../lib/models';
import { requireCrmUser } from '../../../../../lib/crm-auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = await requireCrmUser(req, { superAdmin: true });
  if (auth instanceof NextResponse) return auth;

  try {
    await connectDB();
    const body = await req.json();
    const { leadIds, agentId, agentName } = body;

    if (!Array.isArray(leadIds) || leadIds.length === 0 || !agentId || !agentName) {
      return NextResponse.json({ success: false, message: 'leadIds, agentId, and agentName are required.' }, { status: 400 });
    }

    await Lead.updateMany(
      { _id: { $in: leadIds } },
      {
        $set: {
          assignedTo: agentId,
          assignedAgentName: agentName,
          statusUpdatedAt: new Date(),
        },
        $push: {
          callNotes: {
            agentId,
            agentName,
            note: `Bulk assigned to ${agentName}`,
            status: 'contacted',
            createdAt: new Date(),
          },
        },
      }
    );

    return NextResponse.json({ success: true, message: `Successfully assigned ${leadIds.length} leads to ${agentName}.` });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
