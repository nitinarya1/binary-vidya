import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/db';
import { Certificate, Enrollment } from '../../../../lib/models';
import { getAuthUser } from '../../../../lib/server-auth';
import { lessonKeysFor } from '../../../../lib/courseLessons';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

const MAX_NAME = 80;

// POST { courseId, studentName }
// Issues one certificate per enrolment, only after every lesson in the course is complete.
// Identity comes from the sign-in token; the student may only correct how their name is printed.
export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const authUser = await getAuthUser(req);
    if (!authUser?.email) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const courseId = typeof body.courseId === 'string' ? body.courseId.trim() : '';
    const studentName = (typeof body.studentName === 'string' ? body.studentName : authUser.name || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!courseId) {
      return NextResponse.json({ success: false, message: 'courseId is required.' }, { status: 400 });
    }
    if (!studentName || studentName.length > MAX_NAME || /[<>{}]/.test(studentName)) {
      return NextResponse.json({ success: false, message: 'Enter your name as it should appear (up to 80 characters).' }, { status: 400 });
    }

    const email = String(authUser.email).toLowerCase().trim();
    const enrolled: any = await Enrollment.findOne({ userEmail: email, courseId }).lean();
    if (!enrolled || (enrolled.status && enrolled.status === 'paused')) {
      return NextResponse.json({ success: false, message: 'You are not enrolled in this course.' }, { status: 403 });
    }

    // Already issued: return the same certificate instead of creating another.
    const existing: any = await Certificate.findOne({ userEmail: email, courseId }).lean();
    if (existing) {
      return NextResponse.json({ success: true, certificateId: existing.certificateId, certificate: existing });
    }

    const keys = await lessonKeysFor(courseId);
    const done = new Set<string>(enrolled.completedLessons || []);
    const finished = Boolean(keys && keys.length > 0 && keys.every((k) => done.has(k)));
    if (!finished) {
      return NextResponse.json(
        { success: false, message: 'Finish every lesson in this course to get your certificate.' },
        { status: 403 }
      );
    }

    const certCode = `BV-${Date.now().toString(36).toUpperCase()}-${crypto.randomInt(1000, 10000)}`;
    const cert = await Certificate.create({
      certificateId: certCode,
      certificateCode: certCode,
      studentName,
      userEmail: email,
      courseId,
      courseTitle: enrolled.courseTitle || 'Industrial Training & Internship',
      courseSlug: courseId,
      issuedAt: new Date(),
      status: 'verified',
      grade: 'Grade A+ (Distinction)',
      verificationUrl: `https://binaryvidya.com/certificates/${certCode}`,
    });

    await Enrollment.updateOne(
      { _id: enrolled._id },
      { $set: { certificateId: certCode, certificateRecipientName: studentName, certificateIssuedAt: new Date() } }
    );

    return NextResponse.json({ success: true, certificateId: certCode, certificate: cert });
  } catch (error) {
    console.error('[certificates/issue]', error);
    return NextResponse.json({ success: false, message: 'Could not issue the certificate. Try again.' }, { status: 500 });
  }
}
