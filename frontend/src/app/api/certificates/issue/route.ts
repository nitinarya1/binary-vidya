import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/db';
import { Certificate, Enrollment } from '../../../../lib/models';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { userEmail, studentName, courseId, courseTitle, courseSlug } = body;

    if (!userEmail || !studentName || !courseId) {
      return NextResponse.json(
        { success: false, message: 'userEmail, studentName, and courseId are required.' },
        { status: 400 }
      );
    }

    const normalizedEmail = userEmail.toLowerCase().trim();
    const certCode = `BV-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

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
