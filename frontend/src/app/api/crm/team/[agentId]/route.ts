import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/db';
import { User } from '../../../../../lib/models';
import { requireCrmUser } from '../../../../../lib/crm-auth';

export const dynamic = 'force-dynamic';

export async function DELETE(
  req: Request,
  { params }: { params: { agentId: string } }
) {
  const auth = await requireCrmUser(req, { superAdmin: true });
  if (auth instanceof NextResponse) return auth;

  try {
    await connectDB();
    await User.findByIdAndUpdate(params.agentId, {
      $set: { isTeamMember: false, teamStatus: 'suspended' },
    });
    return NextResponse.json({ success: true, message: 'Agent removed from sales team.' });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message || 'Failed to remove agent' }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: { agentId: string } }
) {
  const auth = await requireCrmUser(req, { superAdmin: true });
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await req.json();
    const { team, department } = body;
    const chosenTeam = team || department;

    if (!chosenTeam) {
      return NextResponse.json({ success: false, message: 'Team is required.' }, { status: 400 });
    }

    await connectDB();
    const updated = await User.findByIdAndUpdate(
      params.agentId,
      { $set: { department: chosenTeam, salesTeam: chosenTeam } },
      { new: true }
    ).select('name email phone department salesTeam teamStatus role');

    if (!updated) {
      return NextResponse.json({ success: false, message: 'Agent not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, agent: updated, message: `Team updated to ${chosenTeam}.` });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message || 'Failed to update agent' }, { status: 500 });
  }
}
