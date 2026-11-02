import { getPublicCourses } from '../../lib/courses';
import CoursesPageClient from './CoursesPageClient';

// Static page, refreshed in the background at most once a minute.
export const revalidate = 60;

export default async function CoursesPage() {
  const { courses, categories } = await getPublicCourses();
  return <CoursesPageClient initialCourses={courses} initialCategories={categories} />;
}
