import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Online Coding Courses with Certificates',
  description:
    'Explore certified online programming courses in Full-Stack Web Development, MERN Stack, React, Cloud Computing, and AI Engineering at Binary Vidya.',
  keywords: [
    'Binary Vidya courses',
    'online coding courses',
    'full stack developer course',
    'web development courses',
    'learn react nodejs',
    'software engineering masterclass',
    'coding certificate online',
  ],
  alternates: {
    canonical: 'https://binaryvidya.com/courses',
  },
  openGraph: {
    title: 'Courses & Masterclasses | Binary Vidya',
    description:
      'Explore certified online programming courses in Full-Stack Web Development, MERN Stack, and Software Engineering.',
    url: 'https://binaryvidya.com/courses',
    siteName: 'Binary Vidya',
    type: 'website',
  },
};

export default function CoursesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: 'Courses | Binary Vidya',
            description:
              'Certified online programming courses in Full-Stack Web Development, React, Node.js, and Software Engineering.',
            url: 'https://binaryvidya.com/courses',
            isPartOf: {
              '@type': 'WebSite',
              name: 'Binary Vidya',
              url: 'https://binaryvidya.com',
            },
            breadcrumb: {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://binaryvidya.com' },
                { '@type': 'ListItem', position: 2, name: 'Courses', item: 'https://binaryvidya.com/courses' },
              ],
            },
          }),
        }}
      />
      {children}
    </>
  );
}
