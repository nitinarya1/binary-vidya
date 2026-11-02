import type { Metadata } from 'next';
import { connectDB } from '../../../lib/db';
import { Course } from '../../../lib/models';
import { courseThumbnailUrl } from '../../../lib/thumbnails';

const SITE = 'https://binaryvidya.com';

// Public, active course by slug (or id), for search metadata only.
async function getCourse(slug: string): Promise<any | null> {
  try {
    await connectDB();
    let course: any = await Course.findOne({ slug, status: 'active' }).select('title slug description category level price instructor thumbnail updatedAt').lean();
    if (!course && /^[0-9a-fA-F]{24}$/.test(slug)) {
      course = await Course.findOne({ _id: slug, status: 'active' }).select('title slug description category level price instructor thumbnail updatedAt').lean();
    }
    return course;
  } catch {
    return null;
  }
}

const absolute = (url: string) => (url.startsWith('http') ? url : `${SITE}${url}`);
const summary = (text: string) => {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  return clean.length > 155 ? `${clean.slice(0, 152).trimEnd()}…` : clean;
};

export const revalidate = 3600;

// Each course page gets its own title, description, canonical URL and share image,
// instead of inheriting the /courses listing's metadata.
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const course = await getCourse(params.slug);
  if (!course) return { title: 'Course', robots: { index: false } };
  const url = `${SITE}/courses/${course.slug}`;
  const description =
    summary(course.description) ||
    `${course.title}: a self-paced course with HD lessons, hands-on projects and a verifiable certificate from Binary Vidya.`;
  const thumb = courseThumbnailUrl(course);
  const images = [thumb ? absolute(thumb) : `${SITE}/images/binary-vidya-logo.png?v=4`];
  return {
    title: { absolute: `${course.title} Course | Binary Vidya` },
    description,
    alternates: { canonical: url },
    openGraph: { title: `${course.title} | Binary Vidya`, description, url, type: 'website', siteName: 'Binary Vidya', images },
    twitter: { card: 'summary_large_image', title: `${course.title} | Binary Vidya`, description, images },
  };
}

export default async function CourseLayout({ children, params }: { children: React.ReactNode; params: { slug: string } }) {
  const course = await getCourse(params.slug);
  // Google "Course" rich result data
  const jsonLd = course && {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: summary(course.description) || course.title,
    url: `${SITE}/courses/${course.slug}`,
    provider: { '@type': 'Organization', name: 'Binary Vidya', sameAs: SITE },
    ...(course.category ? { about: course.category } : {}),
    ...(course.level ? { educationalLevel: course.level } : {}),
    offers: {
      '@type': 'Offer',
      category: Number(course.price) > 0 ? 'Paid' : 'Free',
      price: Number(course.price) || 0,
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
      url: `${SITE}/courses/${course.slug}`,
    },
    hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'Online', courseWorkload: 'PT10H' },
  };
  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />}
      {children}
    </>
  );
}
