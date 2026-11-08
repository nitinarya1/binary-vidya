import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { connectDB } from '../../../../lib/db';
import { User, Course } from '../../../../lib/models';
import { escapeRegex } from '../../../../lib/server-auth';

export const dynamic = 'force-dynamic';

const JWT_SECRET = process.env.JWT_SECRET as string; // required, no fallback

async function authenticateAdmin(req: Request) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { error: 'Authorization token required', status: 401 };
  }

  const token = authHeader.split(' ')[1];
  let decoded: any;
  try {
    decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
  } catch (err) {
    return { error: 'Invalid or expired session', status: 401 };
  }

  await connectDB();
  const requester: any = await User.findById(decoded.id).lean();
  if (!requester) {
    return { error: 'Administrator account not found', status: 404 };
  }

  const { isSuperAdminEmail } = await import('../../../../lib/auth-helpers');
  const isSuper = isSuperAdminEmail(requester.email) && requester.teamStatus !== 'suspended';
  const hasCoursePerm = requester.isTeamMember && requester.teamStatus !== 'suspended' && requester.permissions?.manageCourses;

  if (!isSuper && !hasCoursePerm) {
    return { error: 'Access denied: Super Administrator or Course Management permission required', status: 403 };
  }

  return { requester };
}



// GET: List all courses with metrics
export async function GET(req: Request) {
  try {
    const authResult = await authenticateAdmin(req);
    if ('error' in authResult) {
      return NextResponse.json({ success: false, message: authResult.error }, { status: authResult.status });
    }

    await connectDB();

    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    const query: any = {};
    if (category && category !== 'all') query.category = category;
    if (status && status !== 'all') query.status = status;
    if (search) {
      query.$or = [
        { title: { $regex: escapeRegex(search), $options: 'i' } },
        { instructor: { $regex: escapeRegex(search), $options: 'i' } },
        { tags: { $regex: escapeRegex(search), $options: 'i' } },
      ];
    }

    const courses = await Course.find(query).sort({ createdAt: -1 }).lean();

    const totalCourses = await Course.countDocuments();
    const activeCourses = await Course.countDocuments({ status: 'active' });
    const draftCourses = await Course.countDocuments({ status: 'draft' });
    const totalEnrolled = (await Course.aggregate([{ $group: { _id: null, total: { $sum: '$enrolledCount' } } }]))[0]?.total || 0;

    return NextResponse.json({
      success: true,
      courses: courses.map((c: any) => ({
        id: c._id.toString(),
        title: c.title,
        slug: c.slug,
        description: c.description,
        category: c.category,
        level: c.level,
        duration: c.duration,
        price: c.price,
        instructor: c.instructor,
        tags: c.tags || [],
        thumbnail: c.thumbnail || '',
        brochureUrl: c.brochureUrl || '',
        brochureName: c.brochureName || '',
        chapters: c.chapters || [],
        modules: c.modules || [],
        status: c.status,
        enrolledCount: c.enrolledCount,
        rating: c.rating,
        createdAt: c.createdAt,
      })),
      metrics: {
        totalCourses,
        activeCourses,
        draftCourses,
        totalEnrolled,
      },
    });
  } catch (error: any) {
    console.error('[Admin Courses GET Error]:', error);
    return NextResponse.json({ success: false, message: error.message || 'Failed to fetch courses' }, { status: 500 });
  }
}

// POST: Create a new course
export async function POST(req: Request) {
  try {
    const authResult = await authenticateAdmin(req);
    if ('error' in authResult) {
      return NextResponse.json({ success: false, message: authResult.error }, { status: authResult.status });
    }

    await connectDB();
    const body = await req.json();
    const { title, description, category, level, duration, price, instructor, tags, modules, chapters, thumbnail, status } = body;

    if (!title || !description) {
      return NextResponse.json({ success: false, message: 'Title and description are required' }, { status: 400 });
    }

    const slug = (body.slug || title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') + `-${Date.now().toString().slice(-4)}`;

    const computedModules = Array.isArray(chapters) && chapters.length > 0
      ? chapters.map((ch: any) => ({
          title: ch.title || 'Chapter',
          lecturesCount: Array.isArray(ch.lessons) ? ch.lessons.length : 1,
          duration: ch.description || '1 Hour',
        }))
      : Array.isArray(modules) ? modules : [];

    const newCourse = await Course.create({
      title: title.trim(),
      slug,
      description: description.trim(),
      category: category || 'General',
      level: level || 'Beginner',
      duration: duration || '8 Weeks',
      price: Number(price) || 0,
      originalPrice: Number(body.originalPrice) || Number(price) || 0,
      instructor: instructor || 'Binary Vidya Faculty',
      thumbnail: thumbnail || '',
      brochureUrl: body.brochureUrl ? body.brochureUrl.trim() : '',
      brochureName: body.brochureName ? body.brochureName.trim() : '',
      tags: Array.isArray(tags) ? tags : typeof tags === 'string' ? tags.split(',').map((t: string) => t.trim()).filter(Boolean) : [],
      chapters: Array.isArray(chapters) ? chapters : [],
      modules: computedModules,
      status: status || 'active',
      enrolledCount: 0,
      rating: 5.0,
    });

    return NextResponse.json({
      success: true,
      message: 'Course created successfully!',
      course: newCourse,
    });
  } catch (error: any) {
    console.error('[Admin Courses POST Error]:', error);
    return NextResponse.json({ success: false, message: error.message || 'Failed to create course' }, { status: 500 });
  }
}

// PUT: Update an existing course
export async function PUT(req: Request) {
  try {
    const authResult = await authenticateAdmin(req);
    if ('error' in authResult) {
      return NextResponse.json({ success: false, message: authResult.error }, { status: authResult.status });
    }

    await connectDB();
    const body = await req.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ success: false, message: 'Course ID is required for update' }, { status: 400 });
    }

    if (updates.tags && typeof updates.tags === 'string') {
      updates.tags = updates.tags.split(',').map((t: string) => t.trim()).filter(Boolean);
    }

    const updated = await Course.findByIdAndUpdate(id, { $set: updates }, { new: true });
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Course not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Course updated successfully',
      course: updated,
    });
  } catch (error: any) {
    console.error('[Admin Courses PUT Error]:', error);
    return NextResponse.json({ success: false, message: error.message || 'Failed to update course' }, { status: 500 });
  }
}

// DELETE: Delete a course
export async function DELETE(req: Request) {
  try {
    const authResult = await authenticateAdmin(req);
    if ('error' in authResult) {
      return NextResponse.json({ success: false, message: authResult.error }, { status: authResult.status });
    }

    await connectDB();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, message: 'Course ID parameter is required' }, { status: 400 });
    }

    const deleted = await Course.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Course not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Course deleted successfully',
    });
  } catch (error: any) {
    console.error('[Admin Courses DELETE Error]:', error);
    return NextResponse.json({ success: false, message: error.message || 'Failed to delete course' }, { status: 500 });
  }
}
