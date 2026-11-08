import type { Metadata } from 'next';
import { getHomepageData } from '../lib/getHomepageData';
import { HOME_FAQS } from '../lib/homeFaqs';
import HomePageClient from '../components/home/HomePageClient';

// Static page, refreshed in the background at most once a minute, so navigating
// to Home is instant and Next.js can prefetch it.
export const revalidate = 60;

export const metadata: Metadata = {
  title: { absolute: 'Binary Vidya | Weekend Coding Classes & 2-Month Internship' },
  description:
    'Live weekend coding classes followed by a 2-month internship with mentor code reviews. ₹2,400, open to students and working professionals, with certificates you can verify online.',
  alternates: {
    canonical: 'https://binaryvidya.com',
  },
};

// FAQPage structured data built from the same list the page shows.
const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: HOME_FAQS.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

export default async function HomePage() {
  const { programs, courses } = await getHomepageData();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <HomePageClient initialPrograms={programs} initialCourses={courses} />
    </>
  );
}
