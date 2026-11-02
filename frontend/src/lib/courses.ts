import { connectDB } from './db';
import { Course } from './models';
import { courseThumbnailUrl, chaptersWithThumbnailUrls } from './thumbnails';

// Shape shared by /api/courses and the server-rendered courses page.
export function formatCourseListItem(c: any) {
  const chapters = withoutLessonMedia(chaptersWithThumbnailUrls(c));
  let totalLessons = 0;
  chapters.forEach((ch: any) => {
    if (Array.isArray(ch.lessons)) totalLessons += ch.lessons.length;
  });
  if (totalLessons === 0 && Array.isArray(c.modules)) {
    totalLessons = c.modules.reduce((sum: number, m: any) => sum + (m.lecturesCount || 0), 0);
  }

  return {
    id: c._id.toString(),
    title: c.title,
    slug: c.slug,
    description: c.description,
    category: c.category,
    level: c.level,
    duration: c.duration,
    price: c.price,
    instructor: c.instructor,
    thumbnail: courseThumbnailUrl(c),
    brochureUrl: c.brochureUrl || '',
    brochureName: c.brochureName || '',
    tags: c.tags || [],
    chapters: chapters,
    chaptersCount: chapters.length,
    totalLessons: totalLessons || 20,
    modules: c.modules || [],
    status: c.status,
    enrolledCount: c.enrolledCount || 0,
    rating: c.rating || 4.8,
    createdAt: c.createdAt,
  };
}

// Active courses, newest first, plus their categories. Returns empty lists if the
// DB is unreachable, so the page can still fetch on the client.
export async function getPublicCourses(): Promise<{ courses: any[]; categories: string[] }> {
  try {
    await connectDB();
    const docs = await Course.find({ status: 'active' }).sort({ createdAt: -1 }).lean();
    const categories = await Course.distinct('category', { status: 'active' });
    return JSON.parse(JSON.stringify({ courses: docs.map(formatCourseListItem), categories }));
  } catch (err) {
    console.warn('[getPublicCourses] MongoDB query error:', err);
    return { courses: [], categories: [] };
  }
}

// Lesson media links are only for enrolled students and staff. Public responses keep
// the syllabus (titles, durations, thumbnails) but drop the video and slide URLs.
export function withoutLessonMedia(chapters: any[]): any[] {
  return (chapters || []).map((ch: any) => ({
    ...ch,
    lessons: (ch?.lessons || []).map(({ videoUrl, pptUrl, ...lesson }: any) => ({ ...lesson, videoUrl: '', pptUrl: '' })),
  }));
}
