import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/db';
import { Lead } from '../../../../lib/models';
import { requireCrmUser } from '../../../../lib/crm-auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireCrmUser(req);
  if (auth instanceof NextResponse) return auth;

  try {
    await connectDB();
    const url = new URL(req.url);
    const scope = url.searchParams.get('scope') || 'all';

    const matchQuery: any = {};
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

    const [statusBreakdown, totalLeads, todayLeads, todayContacted, recentActivity] = await Promise.all([
      Lead.aggregate([
        { $match: matchQuery },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Lead.countDocuments(matchQuery),
      Lead.countDocuments({
        ...matchQuery,
        createdAt: { $gte: startOfToday },
      }),
      Lead.countDocuments({
        ...matchQuery,
        lastContactedAt: { $gte: startOfToday },
      }),
      Lead.find(matchQuery)
        .sort({ updatedAt: -1 })
        .limit(8)
        .select('name phone course source status updatedAt statusUpdatedByName assignedAgentName lastContactedAt')
        .lean(),
    ]);

    const statusMap: Record<string, number> = {};
    statusBreakdown.forEach((s: any) => {
      if (s._id) statusMap[s._id] = s.count;
    });

    const converted = statusMap['converted'] || 0;
    const interested = statusMap['interested'] || 0;
    const followUp = statusMap['follow_up'] || 0;
    const conversionRate = totalLeads > 0 ? ((converted / totalLeads) * 100).toFixed(1) : '0.0';

    return NextResponse.json({
      success: true,
      stats: {
        totalLeads,
        todayLeads,
        todayContacted,
        converted,
        interested,
        followUp,
        conversionRate,
        statusBreakdown: statusMap,
        recentActivity,
        myAssignedCount: totalLeads,
        scope,
        serverTime: new Date().toISOString(),
      },
    });
  } catch (err: any) {
    console.error('[CRM Dashboard Direct DB Error]:', err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
