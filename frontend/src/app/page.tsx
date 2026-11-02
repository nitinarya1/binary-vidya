import type { Metadata } from 'next';
import { getHomepageData } from '../lib/getHomepageData';
import HomePageClient from '../components/home/HomePageClient';

// Static page, refreshed in the background at most once a minute, so navigating
// to Home is instant and Next.js can prefetch it.
export const revalidate = 60;

export const metadata: Metadata = {
  title: { absolute: 'Binary Vidya | Coding Courses, Training & 2-Month Internships' },
  description:
    'Master software engineering with industry-grade courses, 2-month verified industrial internships, live weekend cohorts, and verifiable ISO credentials at Binary Vidya.',
  alternates: {
    canonical: 'https://binaryvidya.com',
  },
};

export default async function HomePage() {
  const { programs, courses } = await getHomepageData();
  return <HomePageClient initialPrograms={programs} initialCourses={courses} />;
}
