import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/db';
import { Enrollment } from '../../../../lib/models';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { email, courseId, lessonId, progressPercentage } = body;

    if (!email || !courseId) {
      return NextResponse.json({ success: false, message: 'email and courseId are required.' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const update: any = {
      $set: { updatedAt: new Date() },
    };
    if (progressPercentage !== undefined) {
      update.$set.progressPercentage = progressPercentage;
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
