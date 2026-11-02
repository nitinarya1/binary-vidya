import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { connectDB } from '../../../../lib/db';
import { Order, Enrollment, Course, TrainingInternship, Coupon } from '../../../../lib/models';
import { sendEnrollmentSuccessEmail } from '../../../../lib/serverMailer';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, paymentMethod = 'razorpay' } = body;

    if (
      typeof razorpayOrderId !== 'string' ||
      typeof razorpayPaymentId !== 'string' ||
      typeof razorpaySignature !== 'string' ||
      !razorpayOrderId ||
      !razorpayPaymentId ||
      !razorpaySignature
    ) {
      return NextResponse.json(
        { success: false, message: 'Order ID, payment ID and signature are all required.' },
        { status: 400 }
      );
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      console.error('[Verify Payment] RAZORPAY_KEY_SECRET is not configured');
      return NextResponse.json({ success: false, message: 'Payment service not configured.' }, { status: 500 });
    }

    // Verify HMAC-SHA256 signature (timing-safe). Any mismatch is rejected.
    const expected = crypto.createHmac('sha256', keySecret).update(`${razorpayOrderId}|${razorpayPaymentId}`).digest('hex');
    const a = Buffer.from(expected);
    const b = Buffer.from(razorpaySignature);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      console.warn('[Payment Signature Mismatch] order:', razorpayOrderId);
      return NextResponse.json(
        { success: false, message: 'Payment signature verification failed. Please contact support.' },
        { status: 400 }
      );
    }

    await connectDB();

    // Only trust data stored when WE created the order - never the request body.
    const order: any = await Order.findOne({ razorpayOrderId });
    if (!order) {
      return NextResponse.json({ success: false, message: 'Order not found.' }, { status: 404 });
    }

    const alreadyPaid = order.status === 'paid';
    if (!alreadyPaid) {
      order.status = 'paid';
      order.razorpayPaymentId = razorpayPaymentId;
      order.razorpaySignature = razorpaySignature;
      order.paymentMethod = paymentMethod;
      await order.save();

      if (order.couponCode) {
        await Coupon.updateOne({ code: order.couponCode }, { $inc: { usageCount: 1 } });
      }
    }

    const courseId: string = order.courseId;
    const courseTitle: string = order.courseTitle;
    const userEmail: string = order.userEmail;
    const userName: string = order.userName || 'Student';
    const userId: string = order.userId || '';
    const amountPaid: number = order.amount;

    let isInternship = courseTitle.toLowerCase().includes('internship') || courseTitle.toLowerCase().includes('training');
    if (!isInternship && courseId) {
      const checkInternship = await TrainingInternship.findOne({
        $or: [{ _id: courseId.match(/^[0-9a-fA-F]{24}$/) ? courseId : null }, { slug: courseId }],
      }).lean();
      if (checkInternship) isInternship = true;
    }

    const enrollmentType = isInternship ? 'internship' : 'course';
    const batchName = isInternship ? 'Weekend Industrial Cohort 2026' : 'Cohort 2026 - Active';

    if (!alreadyPaid && !isInternship && courseId && courseId.match(/^[0-9a-fA-F]{24}$/)) {
      await Course.findByIdAndUpdate(courseId, { $inc: { enrolledCount: 1 } });
    }

    await Enrollment.findOneAndUpdate(
      { userEmail: userEmail.toLowerCase().trim(), courseId },
      {
        $set: {
          userId,
          userName,
          courseTitle,
          type: enrollmentType,
          batchName,
          enrolledAt: new Date(),
          orderId: razorpayOrderId,
          paymentId: razorpayPaymentId,
          amountPaid,
          status: 'active',
        },
      },
      { upsert: true, new: true }
    );

    if (!alreadyPaid) {
      sendEnrollmentSuccessEmail({
        userName,
        userEmail,
        courseTitle,
        amountPaid,
        orderId: razorpayOrderId,
        paymentId: razorpayPaymentId,
        batchName,
        isInternship,
      }).catch((emailErr) => console.warn('[Enrollment Email Trigger Error]:', emailErr));
    }

    return NextResponse.json({
      success: true,
      message: 'Payment verified and enrollment activated successfully!',
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      courseTitle,
      userEmail,
    });
  } catch (error: any) {
    console.error('[Verify Payment Route Error]:', error);
    return NextResponse.json({ success: false, message: 'Failed to verify payment' }, { status: 500 });
  }
}
