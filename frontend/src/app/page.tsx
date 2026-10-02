import type { Metadata } from 'next';
import { getHomepageData } from '../lib/getHomepageData';
import HomePageClient from '../components/home/HomePageClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Binary Vidya | Premier Learning, Courses & Industrial Training Internship',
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
