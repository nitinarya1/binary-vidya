import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Training & 2-Month Internship Programs',
  description:
    'Software engineering training from Binary Vidya with live weekend classes, two portfolio projects, a 2-month industrial internship at no extra fee, and 4 credentials you can verify online.',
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
      'Live weekend training, a Minor and a Major project, a 2-month industrial internship and 4 verifiable credentials.',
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
              'Software engineering training with live weekend classes and mentors, two portfolio projects, a 2-month industrial internship and 4 credentials.',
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
