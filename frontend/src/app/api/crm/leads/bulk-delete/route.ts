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
    const { leadIds } = body;

    if (!Array.isArray(leadIds) || leadIds.length === 0) {
      return NextResponse.json({ success: false, message: 'leadIds array is required.' }, { status: 400 });
    }

    const result = await Lead.deleteMany({ _id: { $in: leadIds } });

    return NextResponse.json({ success: true, message: `Successfully deleted ${result.deletedCount} leads.` });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireCrmUser(req, { superAdmin: true });
  if (auth instanceof NextResponse) return auth;

  return POST(req);
}
