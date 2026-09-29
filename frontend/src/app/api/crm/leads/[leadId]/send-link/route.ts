import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../../lib/db';
import { Lead } from '../../../../../../lib/models';

export const dynamic = 'force-dynamic';

export async function POST(
  req: Request,
  { params }: { params: { leadId: string } }
) {
  try {
    await connectDB();
    const { leadId } = params;
    const body = await req.json();
    const { couponCode, courseSlug, agentId, agentName } = body;

    const lead: any = await Lead.findById(leadId).lean();
    if (!lead) {
      return NextResponse.json({ success: false, message: 'Lead not found' }, { status: 404 });
    }

    const targetSlug = courseSlug || 'frontend-developer-training-internship';
    const isTraining = targetSlug.includes('training') || targetSlug.includes('internship');

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://binaryvidya.vercel.app';
    const checkoutPath = isTraining
      ? '/training-and-internship/checkout'
      : `/courses/${targetSlug}/checkout`;

    const checkoutUrl = couponCode
      ? `${baseUrl}${checkoutPath}?coupon=${encodeURIComponent(couponCode.toUpperCase())}`
      : `${baseUrl}${checkoutPath}`;

    await Lead.findByIdAndUpdate(leadId, {
      $set: {
        paymentLinkSent: true,
        paymentLinkSentAt: new Date(),
        couponUsed: couponCode || '',
        status: 'interested',
        lastContactedAt: new Date(),
      },
      $push: {
        callNotes: {
          agentId: agentId || 'agent',
          agentName: agentName || 'Agent',
          note: `Payment link sent for ${targetSlug}${couponCode ? ` with coupon ${couponCode}` : ''}`,
          status: 'interested',
          createdAt: new Date(),
        },
      },
    });

    return NextResponse.json({
      success: true,
      checkoutUrl,
      message: 'Payment link generated successfully',
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
