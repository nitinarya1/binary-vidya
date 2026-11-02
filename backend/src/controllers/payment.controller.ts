import { Request, Response } from 'express';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import { Course } from '../models/Course';
import { Order } from '../models/Order';
import { Enrollment } from '../models/Enrollment';
import { Coupon } from '../models/Coupon';

import { escapeRegex } from '../utils/regex';
import { requireEnv } from '../config/env';

// No fallback keys: missing env vars throw (and are caught as a 500 below).
const getRazorpayKeys = () => ({
  key_id: requireEnv('RAZORPAY_KEY_ID'),
  key_secret: requireEnv('RAZORPAY_KEY_SECRET'),
});

export const getRazorpayClient = () => {
  const { key_id, key_secret } = getRazorpayKeys();
  return new Razorpay({ key_id, key_secret });
};

/**
 * POST /api/payment/create-order
 * Generates an official Razorpay Order for a course checkout with optional coupon discount
 */
export const createOrder = async (req: Request, res: Response) => {
  try {
    const { courseId, couponCode } = req.body;
    const authUser: any = (req as any).user;
    const userEmail: string = authUser?.email;
    const userName: string = authUser?.name;
    const userId: string = authUser?._id?.toString();

    if (!courseId || typeof courseId !== 'string') {
      return res.status(400).json({ success: false, message: 'Course ID is required.' });
    }

    if (!userEmail) {
      return res.status(400).json({ success: false, message: 'User email is required for checkout.' });
    }

    // Find course in database by ID or Slug
    let course: any = null;
    if (typeof courseId === 'string' && courseId.match(/^[0-9a-fA-F]{24}$/)) {
      course = await Course.findById(courseId).lean();
    }
    if (!course) {
      course = await Course.findOne({ slug: courseId }).lean();
    }
    if (!course) {
      course = await Course.findOne({ title: { $regex: new RegExp(`^${escapeRegex(String(courseId))}$`, 'i') } }).lean();
    }

    // Check Training & Internship collection if not found in courses
    if (!course) {
      try {
        const mongoose = await import('mongoose');
        const coll = mongoose.connection.collection('traininginternships');
        let prog: any = null;
        if (typeof courseId === 'string' && courseId.match(/^[0-9a-fA-F]{24}$/)) {
          prog = await coll.findOne({ _id: new mongoose.Types.ObjectId(courseId) });
        }
        if (!prog) {
          prog = await coll.findOne({ slug: courseId });
        }
        if (!prog) {
          prog = await coll.findOne({ title: { $regex: new RegExp(`^${escapeRegex(String(courseId))}$`, 'i') } });
        }
        if (prog) {
          course = {
            _id: prog._id.toString(),
            title: prog.title,
            slug: prog.slug,
            price: prog.trainingPrice !== undefined ? prog.trainingPrice : 2400,
            category: prog.domain || prog.track || 'Training & Internship',
            thumbnail: prog.thumbnail || '',
          };
        }
      } catch (tiErr) {
        console.warn('Error querying traininginternships collection in payment controller:', tiErr);
      }
    }

    // Support default Training & Internship program checkout fallback (₹2,400)
    const isTraining =
      Boolean(course?.category?.includes('Internship') || course?.category?.includes('Training')) ||
      courseId === 'frontend-developer-training-internship';

    if (!course && isTraining) {
      course = {
        _id: 'frontend-developer-training-internship',
        title: 'Frontend Developer Training & 2-Month Internship',
        slug: 'frontend-developer-training-internship',
        price: 2400,
        category: 'Web Development',
        thumbnail: '',
      };
    }

    if (!course) {
      return res.status(404).json({ success: false, message: 'Course or Training Program not found in system.' });
    }

    const originalPrice = Number(course.price) || 0;
    let discountAmount = 0;
    let appliedCoupon: any = null;

    // Validate and apply coupon if provided
    if (couponCode && typeof couponCode === 'string' && couponCode.trim()) {
      const cleanCode = couponCode.trim().toUpperCase();
      const itemType = isTraining ? 'training' : 'courses';

      const foundCoupon = await Coupon.findOne({ code: cleanCode, isActive: true }).lean();
      if (foundCoupon) {
        const isApplicable = foundCoupon.applicableTo === 'all' || foundCoupon.applicableTo === itemType;
        const meetsMin = !foundCoupon.minOrderAmount || originalPrice >= foundCoupon.minOrderAmount;
        const notExpired = !foundCoupon.validUntil || new Date() <= new Date(foundCoupon.validUntil);
        const underLimit =
          !foundCoupon.maxUsageLimit || (foundCoupon.usageCount || 0) < foundCoupon.maxUsageLimit;

        if (isApplicable && meetsMin && notExpired && underLimit) {
          if (foundCoupon.discountType === 'percentage') {
            discountAmount = Math.round((originalPrice * foundCoupon.discountValue) / 100);
            if (foundCoupon.maxDiscountAmount && foundCoupon.maxDiscountAmount > 0) {
              discountAmount = Math.min(discountAmount, foundCoupon.maxDiscountAmount);
            }
          } else if (foundCoupon.discountType === 'fixed') {
            discountAmount = Math.min(originalPrice, foundCoupon.discountValue);
          }

          appliedCoupon = {
            code: foundCoupon.code,
            discountType: foundCoupon.discountType,
            discountValue: foundCoupon.discountValue,
            description: foundCoupon.description,
          };

          // Usage is consumed only once the order is actually paid (see verifyPayment / free-order branch)
        }
      }
    }

    const finalPrice = Math.max(0, originalPrice - discountAmount);

    // If 100% discount coupon applied (finalPrice === 0), complete free enrollment without opening Razorpay
    if (finalPrice === 0) {
      const freeOrderId = `free_ord_${Date.now().toString().slice(-8)}_${Math.random().toString(36).slice(-4)}`;
      const freePaymentId = `free_pay_${appliedCoupon?.code || '100'}_${Date.now().toString().slice(-6)}`;

      const orderDoc = await Order.create({
        userId: userId || '',
        userEmail: userEmail.toLowerCase().trim(),
        userName: userName || 'Student',
        courseId: course._id.toString(),
        courseTitle: course.title,
        amount: 0,
        originalAmount: originalPrice,
        discountAmount: originalPrice,
        couponCode: appliedCoupon ? appliedCoupon.code : '',
        currency: 'INR',
        razorpayOrderId: freeOrderId,
        razorpayPaymentId: freePaymentId,
        paymentMethod: 'coupon_free_discount',
        status: 'paid',
      });

      const isInternship =
        course.title.toLowerCase().includes('internship') ||
        course.title.toLowerCase().includes('training') ||
        course._id.toString().toLowerCase().includes('internship') ||
        course._id.toString().toLowerCase().includes('training');

      if (appliedCoupon?.code) {
        await Coupon.updateOne({ code: appliedCoupon.code }, { $inc: { usageCount: 1 } });
      }

      const enrollmentType = isInternship ? 'internship' : 'course';
      const batchName = isInternship ? 'Frontend Cohort 2026 - Weekend Batch' : 'Cohort 2026 - Active';

      if (typeof course._id === 'string' && course._id.match(/^[0-9a-fA-F]{24}$/)) {
        await Course.findByIdAndUpdate(course._id, { $inc: { enrolledCount: 1 } });
      }

      await Enrollment.findOneAndUpdate(
        { userEmail: userEmail.toLowerCase().trim(), courseId: course._id.toString() },
        {
          $set: {
            userId: userId || '',
            userName: userName || 'Student',
            courseTitle: course.title,
            type: enrollmentType,
            batchName: batchName,
            enrolledAt: new Date(),
            orderId: freeOrderId,
            paymentId: freePaymentId,
            amountPaid: 0,
            status: 'active',
          },
        },
        { upsert: true, new: true }
      );

      return res.json({
        success: true,
        isFree: true,
        orderId: freeOrderId,
        paymentId: freePaymentId,
        amount: 0,
        finalAmount: 0,
        originalAmount: originalPrice,
        discountAmount: originalPrice,
        appliedCoupon,
        currency: 'INR',
        dbOrderId: orderDoc._id.toString(),
        message: '100% discount coupon applied! Free enrollment activated successfully.',
        course: {
          id: course._id.toString(),
          slug: course.slug,
          title: course.title,
          price: course.price,
          thumbnail: course.thumbnail || '',
          category: course.category,
        },
      });
    }

    const amountInPaise = Math.round(finalPrice * 100);
    const receiptId = `rcpt_${Date.now().toString().slice(-8)}_${Math.random().toString(36).slice(-4)}`;

    let rzpOrder: any = null;
    const { key_id, key_secret } = getRazorpayKeys();
    try {
      const razorpay = getRazorpayClient();
      rzpOrder = await razorpay.orders.create({
        amount: amountInPaise,
        currency: 'INR',
        receipt: receiptId,
        notes: {
          courseId: course._id.toString(),
          courseTitle: course.title,
          userEmail,
          couponCode: appliedCoupon ? appliedCoupon.code : '',
          originalPrice: originalPrice.toString(),
          discountAmount: discountAmount.toString(),
        },
      });
      console.log(`[Razorpay Order Created] Order ID: ${rzpOrder.id} for amount: ₹${finalPrice} (Original: ₹${originalPrice}, Coupon: ${appliedCoupon?.code || 'None'})`);
    } catch (rzpErr: any) {
      console.warn('[Razorpay API Warning]:', rzpErr.message);
    }

    // Never fabricate an order id: a failed Razorpay call must surface as an error.
    if (!rzpOrder || !rzpOrder.id) {
      return res.status(502).json({
        success: false,
        message: 'Payment gateway is unavailable right now. Please try again in a moment.',
      });
    }

    // Save Order in MongoDB
    const orderDoc = await Order.create({
      userId: userId || '',
      userEmail: userEmail.toLowerCase().trim(),
      userName: userName || 'Student',
      courseId: course._id.toString(),
      courseTitle: course.title,
      amount: finalPrice,
      originalAmount: originalPrice,
      discountAmount,
      couponCode: appliedCoupon ? appliedCoupon.code : '',
      currency: 'INR',
      razorpayOrderId: rzpOrder.id,
      status: 'created',
    });

    res.json({
      success: true,
      orderId: rzpOrder.id,
      amount: rzpOrder.amount, // in paise
      finalAmount: finalPrice,
      originalAmount: originalPrice,
      discountAmount,
      appliedCoupon,
      currency: rzpOrder.currency,
      keyId: key_id,
      dbOrderId: orderDoc._id.toString(),
      course: {
        id: course._id.toString(),
        slug: course.slug,
        title: course.title,
        price: course.price,
        thumbnail: course.thumbnail || '',
        category: course.category,
      },
    });
  } catch (error: any) {
    console.error('[Create Order Error]:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initialize payment order',
    });
  }
};

/**
 * POST /api/payment/verify
 * Verifies Razorpay payment signature and activates student enrollment
 */
export const verifyPayment = async (req: Request, res: Response) => {
  try {
    const razorpayOrderId = req.body.razorpayOrderId || req.body.orderId;
    const razorpayPaymentId = req.body.razorpayPaymentId || req.body.paymentId;
    const razorpaySignature = req.body.razorpaySignature || req.body.signature;
    const paymentMethod = req.body.paymentMethod || req.body.method || 'razorpay';

    if (
      typeof razorpayOrderId !== 'string' ||
      typeof razorpayPaymentId !== 'string' ||
      typeof razorpaySignature !== 'string' ||
      !razorpayOrderId ||
      !razorpayPaymentId ||
      !razorpaySignature
    ) {
      return res.status(400).json({
        success: false,
        message: 'Order ID, payment ID and signature are all required.',
      });
    }

    // 1. Verify HMAC-SHA256 signature (timing-safe). Reject on any mismatch.
    const { key_secret } = getRazorpayKeys();
    const expected = crypto
      .createHmac('sha256', key_secret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');
    const a = Buffer.from(expected);
    const b = Buffer.from(razorpaySignature);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      console.warn('[Signature Mismatch] order:', razorpayOrderId);
      return res.status(400).json({ success: false, message: 'Payment verification failed.' });
    }

    // 2. The order must exist and belong to the signed-in user
    const order = await Order.findOne({ razorpayOrderId });
    const authEmail = String((req as any).user?.email || '').toLowerCase().trim();
    if (!order || order.userEmail !== authEmail) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    // 3. Idempotent: don't double-count if already processed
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
      if (typeof order.courseId === 'string' && order.courseId.match(/^[0-9a-fA-F]{24}$/)) {
        await Course.findByIdAndUpdate(order.courseId, { $inc: { enrolledCount: 1 } });
      }
    }

    const isInternship =
      order.courseId.toLowerCase().includes('internship') ||
      order.courseId.toLowerCase().includes('training') ||
      order.courseTitle.toLowerCase().includes('internship') ||
      order.courseTitle.toLowerCase().includes('training');

    await Enrollment.findOneAndUpdate(
      { userEmail: order.userEmail, courseId: order.courseId },
      {
        $set: {
          userId: order.userId || '',
          userName: order.userName || 'Student',
          courseTitle: order.courseTitle,
          type: isInternship ? 'internship' : 'course',
          batchName: isInternship ? 'Frontend Cohort 2026 - Weekend Batch' : 'Cohort 2026 - Active',
          enrolledAt: new Date(),
          orderId: order.razorpayOrderId,
          paymentId: order.razorpayPaymentId,
          amountPaid: order.amount,
          status: 'active',
        },
      },
      { upsert: true, new: true }
    );

    res.json({
      success: true,
      message: 'Payment completed and verified successfully! You are enrolled in the program.',
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      courseTitle: order.courseTitle,
    });
  } catch (error: any) {
    console.error('[Verify Payment Error]:', error);
    res.status(500).json({ success: false, message: 'Failed to verify payment' });
  }
};
