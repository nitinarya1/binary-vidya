import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/db';
import { Enrollment } from '../../../../lib/models';
import { getAuthUser } from '../../../../lib/server-auth';
import { lessonKeysFor } from '../../../../lib/courseLessons';

export const dynamic = 'force-dynamic';

// POST { courseId, lessonId, completed? }
// Marks one lesson complete (or not). Only lesson ids that exist in the course are accepted,
// and the percentage is always worked out here, never taken from the browser.
export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const authUser = await getAuthUser(req);
    if (!authUser?.email) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const courseId = typeof body.courseId === 'string' ? body.courseId.trim() : '';
    const lessonId = typeof body.lessonId === 'string' ? body.lessonId : '';
    const completed = body.completed !== false;
    if (!courseId || !lessonId || courseId.length > 200 || lessonId.length > 400) {
      return NextResponse.json({ success: false, message: 'courseId and lessonId are required.' }, { status: 400 });
    }

    const email = String(authUser.email).toLowerCase().trim();
    const enrollment: any = await Enrollment.findOne({ userEmail: email, courseId }).lean();
    if (!enrollment) {
      return NextResponse.json({ success: false, message: 'You are not enrolled in this course.' }, { status: 403 });
    }

    const keys = await lessonKeysFor(courseId);
    if (!keys || !keys.includes(lessonId)) {
      return NextResponse.json({ success: false, message: 'Unknown lesson.' }, { status: 400 });
    }

    const current = new Set<string>((enrollment.completedLessons || []).filter((k: string) => keys.includes(k)));
    if (completed) current.add(lessonId);
    else current.delete(lessonId);

    const completedLessons = Array.from(current);
    const progressPercentage = keys.length > 0 ? Math.round((completedLessons.length / keys.length) * 100) : 0;

    await Enrollment.updateOne(
      { _id: enrollment._id },
      { $set: { completedLessons, progressPercentage, updatedAt: new Date() } }
    );

    return NextResponse.json({ success: true, completedLessons, progressPercentage, totalLessons: keys.length });
  } catch (error) {
    console.error('[update-progress]', error);
    return NextResponse.json({ success: false, message: 'Could not save your progress.' }, { status: 500 });
  }
}
