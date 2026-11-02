import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/db';
import { Certificate, Enrollment } from '../../../../lib/models';
import { getAuthUser } from '../../../../lib/server-auth';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const authUser = await getAuthUser(req);
    if (!authUser?.email) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    const body = await req.json();
    const { studentName, courseId, courseTitle, courseSlug } = body;
    const userEmail: string = authUser.email;

    // Must be enrolled in the course to receive a certificate
    const enrolled = await Enrollment.findOne({ userEmail: userEmail.toLowerCase().trim(), courseId }).lean();
    if (!enrolled) {
      return NextResponse.json({ success: false, message: 'You are not enrolled in this course.' }, { status: 403 });
    }

    if (!userEmail || !studentName || !courseId) {
      return NextResponse.json(
        { success: false, message: 'userEmail, studentName, and courseId are required.' },
        { status: 400 }
      );
    }

    const normalizedEmail = userEmail.toLowerCase().trim();
    const certCode = `BV-${Date.now().toString(36).toUpperCase()}-${crypto.randomInt(1000, 10000)}`;

    const cert = await Certificate.create({
      certificateId: certCode,
      certificateCode: certCode,
      studentName: studentName.trim(),
      userEmail: normalizedEmail,
      courseId,
      courseTitle: courseTitle || 'Industrial Training & Internship',
      courseSlug: courseSlug || courseId,
      issuedAt: new Date(),
      status: 'verified',
      grade: 'Grade A+ (Distinction)',
      verificationUrl: `https://binaryvidya.com/certificates/${certCode}`,
    });

    await Enrollment.findOneAndUpdate(
      { userEmail: normalizedEmail, courseId },
      {
        $set: {
          certificateId: certCode,
          certificateRecipientName: studentName.trim(),
          certificateIssuedAt: new Date(),
        },
      }
    );

    return NextResponse.json({
      success: true,
      certificate: cert,
      message: 'Certificate issued successfully.',
    });
  } catch (error: any) {
    console.error('[Certificate Issue Direct DB Error]:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to issue certificate' },
      { status: 500 }
    );
  }
}
