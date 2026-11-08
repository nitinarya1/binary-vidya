import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Online Coding Courses with Certificates',
  description:
    'Self-paced programming courses from Binary Vidya in full-stack web development, MERN, React, cloud computing and AI engineering, each with a verifiable certificate.',
  keywords: [
    'Binary Vidya courses',
    'online coding courses',
    'full stack developer course',
    'web development courses',
    'learn react nodejs',
    'coding certificate online',
  ],
  alternates: {
    canonical: 'https://binaryvidya.com/courses',
  },
  openGraph: {
    title: 'Courses | Binary Vidya',
    description:
      'Self-paced programming courses in full-stack web development, MERN and software engineering, with a verifiable certificate.',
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
              'Self-paced programming courses in full-stack web development, React, Node.js and software engineering.',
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
