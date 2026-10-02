import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Training & Internship Programs | 2-Month Guaranteed Internship | Binary Vidya',
  description:
    'Apply for Binary Vidya\'s industry-grade software engineering training with a 2-month guaranteed industrial internship, live weekend classes, capstone projects, and 4 verifiable ISO credentials.',
  keywords: [
    'internship',
    'web development internship',
    'software engineering internship',
    'coding internship with certificate',
    '2 month industrial internship',
    'frontend developer training internship',
    'full stack internship',
    'Binary Vidya internship',
    'guaranteed tech internship',
    'industrial training and internship',
  ],
  alternates: {
    canonical: 'https://binaryvidya.com/training-and-internship',
  },
  openGraph: {
    title: 'Training & Internship Programs | Binary Vidya',
    description:
      'Guaranteed 2-Month Industrial Internship with Weekend Live Training, Enterprise Projects, and 4 Verifiable Credentials.',
    url: 'https://binaryvidya.com/training-and-internship',
    siteName: 'Binary Vidya',
    type: 'website',
  },
};

export default function TrainingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'EducationalOccupationalProgram',
            name: 'Industrial Training & 2-Month Internship Program',
            description:
              'Comprehensive software engineering training with 2-month verified industrial internship, real-world capstone projects, live mentorship, and 4 credentials.',
            provider: {
              '@type': 'EducationalOrganization',
              name: 'Binary Vidya',
              url: 'https://binaryvidya.com',
            },
            timeToComplete: 'P2M',
            occupationalCategory: 'Software Developer',
            educationalCredentialAwarded:
              'ISO-Compliant Certificate of Training & Industrial Internship Completion',
            url: 'https://binaryvidya.com/training-and-internship',
            breadcrumb: {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://binaryvidya.com' },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: 'Training & Internship',
                  item: 'https://binaryvidya.com/training-and-internship',
                },
              ],
            },
          }),
        }}
      />
      {children}
    </>
  );
}
