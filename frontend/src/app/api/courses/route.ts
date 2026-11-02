import { NextResponse } from 'next/server';
import { connectDB } from '../../../lib/db';
import { Course } from '../../../lib/models';
import { formatCourseListItem } from '../../../lib/courses';
import { escapeRegex } from '../../../lib/server-auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    await connectDB();

    const category = searchParams.get('category');
    const level = searchParams.get('level');
    const search = searchParams.get('search');
    const limit = searchParams.get('limit');
    const status = searchParams.get('status') || 'active';

    const query: any = {};
    if (status !== 'all') query.status = status;
    if (category && category !== 'all') {
      query.category = { $regex: new RegExp(`^${escapeRegex(category)}$`, 'i') };
    }
    if (level && level !== 'all') query.level = level;
    if (search) {
      query.$or = [
        { title: { $regex: escapeRegex(search), $options: 'i' } },
        { description: { $regex: escapeRegex(search), $options: 'i' } },
        { instructor: { $regex: escapeRegex(search), $options: 'i' } },
        { tags: { $regex: escapeRegex(search), $options: 'i' } },
      ];
    }

    let courseQuery = Course.find(query).sort({ createdAt: -1 });
    if (limit) courseQuery = courseQuery.limit(Number(limit));

    const courses = await courseQuery.lean();

    const formatted = courses.map(formatCourseListItem);

    const categoriesList = await Course.distinct('category', { status: 'active' });

    return NextResponse.json({
      success: true,
      count: formatted.length,
      categories: categoriesList,
      courses: formatted,
    });
  } catch (error: any) {
    console.error('[Public Courses GET Error]:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch courses' },
      { status: 500 }
    );
  }
}
