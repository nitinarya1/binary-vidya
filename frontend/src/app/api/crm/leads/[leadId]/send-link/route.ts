import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../../lib/db';
import { Lead } from '../../../../../../lib/models';
import { requireCrmUser } from '../../../../../../lib/crm-auth';

export const dynamic = 'force-dynamic';

export async function POST(
  req: Request,
  { params }: { params: { leadId: string } }
) {
  const auth = await requireCrmUser(req);
  if (auth instanceof NextResponse) return auth;

  try {
    await connectDB();
    const { leadId } = params;
    const body = await req.json();
    const { couponCode, courseSlug, courseTitle, itemType, agentId, agentName, message } = body;

    const lead: any = await Lead.findById(leadId).lean();
    if (!lead) {
      return NextResponse.json({ success: false, message: 'Lead not found' }, { status: 404 });
    }

    const targetSlug = courseSlug || 'frontend-developer-training-internship';
    const isTraining =
      itemType === 'training' ||
      targetSlug.includes('training') ||
      targetSlug.includes('internship');

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://binaryvidya.com';
    const cleanCoupon = couponCode ? couponCode.trim().toUpperCase() : '';
    const cleanPhone = (lead.phone || '').replace(/\D/g, '').slice(-10);

    // Standard Checkout Page Link
    const checkoutPath = isTraining
      ? `/training-and-internship/checkout?program=${encodeURIComponent(targetSlug)}`
      : `/courses/${targetSlug}/checkout`;
    const checkoutUrl = cleanCoupon
      ? (checkoutPath.includes('?') ? `${baseUrl}${checkoutPath}&coupon=${encodeURIComponent(cleanCoupon)}` : `${baseUrl}${checkoutPath}?coupon=${encodeURIComponent(cleanCoupon)}`)
      : `${baseUrl}${checkoutPath}`;

    // Direct Instant 1-Click Payment Link (pre-fills student details)
    const directParams = new URLSearchParams();
    if (isTraining) directParams.set('program', targetSlug);
    if (cleanCoupon) directParams.set('coupon', cleanCoupon);
    if (lead.name) directParams.set('name', lead.name);
    if (cleanPhone) directParams.set('phone', cleanPhone);
    if (lead.email) directParams.set('email', lead.email);
    directParams.set('direct', 'true');

    const directPath = isTraining ? '/training-and-internship/checkout' : `/courses/${targetSlug}/checkout`;
    const directPaymentUrl = `${baseUrl}${directPath}?${directParams.toString()}`;

    // Pre-formatted WhatsApp share link
    const displayTitle = courseTitle || targetSlug.replace(/-/g, ' ');
    const waMessage = encodeURIComponent(
      `Hello ${lead.name || 'Student'},\n\nHere is your official Binary Vidya enrollment & payment link for *${displayTitle}*:\n🔗 ${directPaymentUrl}${cleanCoupon ? `\n\n🎉 Use Coupon *${cleanCoupon}* for instant discount.` : ''}\n\nPlease complete your enrollment to confirm your batch & cohort seat!\n\nBest regards,\nBinary Vidya Team`
    );
    const whatsappUrl = cleanPhone ? `https://wa.me/91${cleanPhone}?text=${waMessage}` : '';

    await Lead.findByIdAndUpdate(leadId, {
      $set: {
        paymentLinkSent: true,
        paymentLinkSentAt: new Date(),
        couponUsed: cleanCoupon || '',
        status: 'interested',
        lastContactedAt: new Date(),
      },
      $push: {
        callNotes: {
          agentId: agentId || 'agent',
          agentName: agentName || 'Agent',
          note: `Payment link sent for ${displayTitle}${cleanCoupon ? ` with coupon ${cleanCoupon}` : ''}. ${message || ''}`.trim(),
          status: 'interested',
          createdAt: new Date(),
        },
      },
    });

    return NextResponse.json({
      success: true,
      checkoutUrl,
      directPaymentUrl,
      whatsappUrl,
      message: 'Payment link generated successfully',
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
