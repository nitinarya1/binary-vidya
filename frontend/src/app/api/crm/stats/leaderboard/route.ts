import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/db';
import { User, Lead } from '../../../../../lib/models';
import { requireCrmUser } from '../../../../../lib/crm-auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireCrmUser(req);
  if (auth instanceof NextResponse) return auth;

  try {
    await connectDB();
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

    const agents = await User.find({
      $or: [{ isTeamMember: true }, { role: 'admin' }],
    })
      .select('_id name email role department salesTeam avatar')
      .lean();

    const [todayCallsAgg, conversionsAgg] = await Promise.all([
      Lead.aggregate([
        { $unwind: '$callNotes' },
        { $match: { 'callNotes.createdAt': { $gte: startOfToday } } },
        {
          $group: {
            _id: '$callNotes.agentId',
            agentName: { $first: '$callNotes.agentName' },
            callsToday: { $sum: 1 },
          },
        },
        { $sort: { callsToday: -1 } },
      ]),
      Lead.aggregate([
        { $match: { status: 'converted' } },
        {
          $group: {
            _id: '$assignedTo',
            conversions: { $sum: 1 },
          },
        },
      ]),
    ]);

    const convMap: Record<string, number> = {};
    conversionsAgg.forEach((c: any) => {
      if (c._id) convMap[String(c._id)] = c.conversions;
    });

    const callsMap: Record<string, number> = {};
    todayCallsAgg.forEach((c: any) => {
      if (c._id) callsMap[String(c._id)] = c.callsToday;
    });

    const rankings = agents.map((agent: any) => {
      const idStr = agent._id.toString();
      const team = agent.department || agent.salesTeam || 'BDA';
      return {
        agentId: idStr,
        name: agent.name,
        email: agent.email,
        team,
        avatar: agent.avatar,
        callsToday: callsMap[idStr] || 0,
        conversions: convMap[idStr] || 0,
      };
    });

    rankings.sort((a, b) => b.conversions - a.conversions || b.callsToday - a.callsToday);

    return NextResponse.json({
      success: true,
      rankings,
      serverTime: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('[CRM Leaderboard Direct DB Error]:', err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
