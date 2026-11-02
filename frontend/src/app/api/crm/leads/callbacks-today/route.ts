import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/db';
import { Lead } from '../../../../../lib/models';
import { requireCrmUser } from '../../../../../lib/crm-auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireCrmUser(req);
  if (auth instanceof NextResponse) return auth;

  try {
    await connectDB();
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const query = {
      followUpAt: { $gte: startOfToday, $lte: endOfToday },
    };

    const [count, leads] = await Promise.all([
      Lead.countDocuments(query),
      Lead.find(query).sort({ followUpAt: 1 }).limit(100).lean(),
    ]);

    return NextResponse.json({ success: true, count, leads });
  } catch (err: any) {
    console.error('[Callbacks Today Direct DB Error]:', err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
