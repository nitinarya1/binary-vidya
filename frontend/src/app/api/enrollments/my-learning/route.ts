import { NextResponse } from 'next/server';
import { getAuthUser } from '../../../../lib/server-auth';
import { connectDB } from '../../../../lib/db';
import { Enrollment, Order, Course, TrainingInternship, Certificate } from '../../../../lib/models';
import { buildInternshipChapters } from '../../../../lib/courseLessons';

export const dynamic = 'force-dynamic';

async function queryMongoDirectly(email: string) {
  await connectDB();
  const normalizedEmail = email.toLowerCase().trim();

  const [enrollments, paidOrders, userCertificates] = await Promise.all([
    Enrollment.find({ userEmail: normalizedEmail }).sort({ enrolledAt: -1 }).lean(),
    Order.find({ userEmail: normalizedEmail, status: 'paid' }).lean(),
    Certificate.find({ userEmail: normalizedEmail }).lean(),
  ]);

  const enrolledCourseMap = new Map<string, any>();

  enrollments.forEach((e: any) => {
    const key = e.courseId ? e.courseId.toString() : '';
    if (!key) return;
    enrolledCourseMap.set(key, {
      enrollmentId: e._id.toString(),
      courseTitle: e.courseTitle || '',
      batchName: e.batchName || (e.type === 'internship' ? 'Weekend Industrial Cohort 2026' : 'Cohort 2026 - Active'),
      enrolledAt: e.enrolledAt || e.createdAt,
      progressPercentage: e.progressPercentage || 0,
      completedLessons: e.completedLessons || [],
      type: e.type || (e.courseTitle?.toLowerCase().includes('internship') ? 'internship' : 'course'),
      status: e.status || 'active',
      certificateId: e.certificateId || '',
      certificateRecipientName: e.certificateRecipientName || '',
    });
  });

  paidOrders.forEach((o: any) => {
    const cId = o.courseId ? o.courseId.toString() : '';
    if (!cId) return;
    const isInternship =
      (o.courseTitle && (o.courseTitle.toLowerCase().includes('internship') || o.courseTitle.toLowerCase().includes('training'))) ||
      cId.toLowerCase().includes('internship') ||
      cId.toLowerCase().includes('training');

    if (!enrolledCourseMap.has(cId)) {
      enrolledCourseMap.set(cId, {
        courseTitle: o.courseTitle || '',
        batchName: isInternship ? 'Weekend Industrial Cohort 2026' : 'Cohort 2026 - Active',
        enrolledAt: o.createdAt,
        progressPercentage: 0,
        completedLessons: [],
        type: isInternship ? 'internship' : 'course',
        status: 'active',
      });
    }
  });

  userCertificates.forEach((c: any) => {
    const match =
      enrolledCourseMap.get(c.courseId?.toString()) ||
      (c.courseSlug && enrolledCourseMap.get(c.courseSlug));
    if (match) {
      match.certificateId = c.certificateId;
      match.certificateRecipientName = c.studentName;
      match.progressPercentage = 100;
      match.status = 'completed';
    }
  });

  const courseIds = Array.from(enrolledCourseMap.keys());
  if (courseIds.length === 0) {
    return [];
  }

  const validObjectIds = courseIds.filter((id) => id.match(/^[0-9a-fA-F]{24}$/));

  const [courses, internships] = await Promise.all([
    Course.find({
      $or: [{ _id: { $in: validObjectIds } }, { slug: { $in: courseIds } }],
    }).lean(),
    TrainingInternship.find({
      $or: [{ _id: { $in: validObjectIds } }, { slug: { $in: courseIds } }],
    }).lean(),
  ]);

  const formattedList: any[] = [];
  const addedIds = new Set<string>();

  // Format courses
  courses.forEach((c: any) => {
    const matchId = c._id.toString();
    const meta = enrolledCourseMap.get(matchId) || enrolledCourseMap.get(c.slug) || {};

    const chapters = Array.isArray(c.chapters) ? c.chapters : [];
    let totalLessons = 0;
    chapters.forEach((ch: any) => {
      if (Array.isArray(ch.lessons)) totalLessons += ch.lessons.length;
    });
    if (totalLessons === 0 && Array.isArray(c.modules)) {
      totalLessons = c.modules.reduce((acc: number, m: any) => acc + (m.lecturesCount || 0), 0);
    }
    if (totalLessons === 0) totalLessons = 1;

    const completedCount = (meta.completedLessons || []).length;
    const progress = meta.progressPercentage || 0;
    const isComplete = completedCount >= totalLessons && progress >= 100;

    addedIds.add(matchId);
    if (c.slug) addedIds.add(c.slug);

    formattedList.push({
      id: matchId,
      title: c.title,
      slug: c.slug,
      description: c.description,
      category: c.category || 'Engineering',
      level: c.level || 'All Levels',
      duration: c.duration || '8 Weeks',
      thumbnail: c.thumbnail || '',
      instructor: c.instructor || 'Binary Vidya Faculty',
      chapters: chapters,
      chaptersCount: chapters.length,
      totalLessons: totalLessons,
      modules: c.modules || [],
      batchName: meta.batchName || 'Cohort 2026 - Active',
      enrolledAt: meta.enrolledAt,
      progressPercentage: progress,
      completedLessons: meta.completedLessons || [],
      completedLessonsCount: completedCount,
      type: 'course',
      status: meta.status || 'active',
      certificateId: meta.certificateId || '',
      certificateRecipientName: meta.certificateRecipientName || '',
      certificateUnlocked: !!meta.certificateId || isComplete,
    });
  });

  // Format internships
  internships.forEach((item: any) => {
    const matchId = item._id.toString();
    const meta = enrolledCourseMap.get(matchId) || enrolledCourseMap.get(item.slug) || {};

    const chapters = buildInternshipChapters(item);
    let totalLessons = 0;
    chapters.forEach((ch: any) => {
      if (Array.isArray(ch.lessons)) totalLessons += ch.lessons.length;
    });
    if (totalLessons === 0) totalLessons = 12;

    const completedCount = (meta.completedLessons || []).length;
    const progress = meta.progressPercentage || 0;
    const isComplete = completedCount >= totalLessons && progress >= 100;

    addedIds.add(matchId);
    if (item.slug) addedIds.add(item.slug);

    formattedList.push({
      id: matchId,
      title: item.title,
      slug: item.slug || 'frontend-developer-training-internship',
      description: item.description || item.subtitle || 'Comprehensive Industrial Training & Internship with Weekend Live Batches.',
      category: 'Training & Internship',
      level: item.eligibility || 'All Levels',
      duration: item.duration || '2 Months',
      thumbnail: item.thumbnail || '',
      instructor: 'Binary Vidya Technical Mentors',
      chapters: chapters,
      chaptersCount: chapters.length,
      totalLessons: totalLessons,
      modules: [
        { title: 'Section 1: Frontend Engineering Training', lecturesCount: 6, duration: '14 Hours' },
        { title: 'Section 2: Minor Project (SaaS Pulse)', lecturesCount: 3, duration: '4.5 Hours' },
        { title: 'Section 3: Major Project (Binary Studio)', lecturesCount: 3, duration: '7.5 Hours' },
      ],
      batchName: meta.batchName || 'Weekend Industrial Cohort 2026',
      enrolledAt: meta.enrolledAt,
      progressPercentage: progress,
      completedLessons: meta.completedLessons || [],
      completedLessonsCount: completedCount,
      type: 'internship',
      status: meta.status || 'active',
      certificateId: meta.certificateId || '',
      certificateRecipientName: meta.certificateRecipientName || '',
      certificateUnlocked: !!meta.certificateId || isComplete,
    });
  });

  // Fallback for any internship purchases not yet in TrainingInternship collection
  for (const [key, meta] of Array.from(enrolledCourseMap.entries())) {
    if (addedIds.has(key)) continue;

    const isInternshipKey =
      key.toLowerCase().includes('internship') ||
      key.toLowerCase().includes('training') ||
      meta.type === 'internship' ||
      (meta.courseTitle && (meta.courseTitle.toLowerCase().includes('internship') || meta.courseTitle.toLowerCase().includes('training')));

    if (isInternshipKey) {
      const defaultInternship = await TrainingInternship.findOne({ status: { $ne: 'closed' } }).lean();
      const chapters = buildInternshipChapters(defaultInternship);
      let totalLessons = 0;
      chapters.forEach((ch: any) => {
        if (Array.isArray(ch.lessons)) totalLessons += ch.lessons.length;
      });
      if (totalLessons === 0) totalLessons = 12;

      const completedCount = (meta.completedLessons || []).length;
      const progress = meta.progressPercentage || 0;
      const isComplete = completedCount >= totalLessons && progress >= 100;

      addedIds.add(key);

      formattedList.push({
        id: key,
        title: meta.courseTitle || defaultInternship?.title || 'Frontend Developer Training & 2-Month Internship',
        slug: key.includes('-') ? key : defaultInternship?.slug || 'frontend-developer-training-internship',
        description: defaultInternship?.description || defaultInternship?.subtitle || 'Comprehensive Frontend Engineering Training with Weekend Live Batches, Minor & Major Projects, and 2-Month Industrial Internship.',
        category: 'Training & Internship',
        level: 'All Levels',
        duration: defaultInternship?.duration || '2 Months',
        thumbnail: defaultInternship?.thumbnail || '',
        instructor: 'Binary Vidya Technical Mentors',
        chapters: chapters,
        chaptersCount: chapters.length,
        totalLessons: totalLessons,
        modules: [
          { title: 'Section 1: Frontend Engineering Training', lecturesCount: 6, duration: '14 Hours' },
          { title: 'Section 2: Minor Project (SaaS Pulse)', lecturesCount: 3, duration: '4.5 Hours' },
          { title: 'Section 3: Major Project (Binary Studio)', lecturesCount: 3, duration: '7.5 Hours' },
        ],
        batchName: meta.batchName || 'Weekend Industrial Cohort 2026',
        enrolledAt: meta.enrolledAt,
        progressPercentage: progress,
        completedLessons: meta.completedLessons || [],
        completedLessonsCount: completedCount,
        type: 'internship',
        status: meta.status || 'active',
        certificateId: meta.certificateId || '',
        certificateRecipientName: meta.certificateRecipientName || '',
        certificateUnlocked: !!meta.certificateId || isComplete,
      });
    }
  }

  return formattedList;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const authHeader = req.headers.get('authorization');

  // Identity comes ONLY from the verified token. ?email= is ignored.
  const authUser = await getAuthUser(req);
  if (!authUser?.email) {
    return NextResponse.json(
      { success: false, message: 'Authentication required.', courses: [] },
      { status: 401 }
    );
  }
  const email: string = String(authUser.email).toLowerCase().trim();

  // Direct high-speed MongoDB execution for fastest LMS experience
  if (email) {
    try {
      const directCourses = await queryMongoDirectly(email);
      return NextResponse.json({
        success: true,
        count: directCourses.length,
        userEmail: email,
        courses: directCourses,
      });
    } catch (directErr: any) {
      console.error('[Next.js My-Learning Direct Error]:', directErr);
    }
  }

  // Fallback for edge cases without direct DB match
  try {
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
    if (backendUrl && backendUrl !== 'http://localhost:5000') {
      const headers: any = { 'Content-Type': 'application/json' };
      if (authHeader) headers['authorization'] = authHeader;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1200);

      const queryStr = '';
      const res = await fetch(`${backendUrl}/api/enrollments/my-learning?${queryStr}`, {
        headers,
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.courses)) {
          return NextResponse.json(data);
        }
      }
    }
  } catch (backendErr) {}

  return NextResponse.json({
    success: true,
    count: 0,
    courses: [],
  });
}
