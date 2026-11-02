import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/db';
import { Enrollment } from '../../../../lib/models';
import { getAuthUser } from '../../../../lib/server-auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const authUser = await getAuthUser(req);
    if (!authUser?.email) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    const body = await req.json();
    const { courseId, lessonId, progressPercentage } = body;

    if (!courseId) {
      return NextResponse.json({ success: false, message: 'courseId is required.' }, { status: 400 });
    }

    const normalizedEmail = String(authUser.email).toLowerCase().trim();
    const update: any = {
      $set: { updatedAt: new Date() },
    };
    if (progressPercentage !== undefined) {
      update.$set.progressPercentage = Math.max(0, Math.min(100, Number(progressPercentage) || 0));
    }
    if (lessonId) {
      update.$addToSet = { completedLessons: lessonId };
    }

    const updated = await Enrollment.findOneAndUpdate(
      { userEmail: normalizedEmail, courseId },
      update,
      { new: true }
    ).lean();

    return NextResponse.json({ success: true, enrollment: updated, message: 'Lesson progress updated successfully.' });
  } catch (error: any) {
    console.error('[Progress Direct DB Error]:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update lesson progress' },
      { status: 500 }
    );
  }
}
