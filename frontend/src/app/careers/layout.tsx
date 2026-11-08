import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Careers: Engineering and Mentor Jobs',
  description:
    'Open roles at Binary Vidya for mentors, full-stack engineers, course instructors and campus ambassadors. Remote, anywhere in India.',
  keywords: [
    'careers at binary vidya',
    'tech jobs binary vidya',
    'coding instructor jobs',
    'software engineering jobs',
    'campus ambassador program',
  ],
  alternates: {
    canonical: 'https://binaryvidya.com/careers',
  },
  openGraph: {
    title: 'Careers at Binary Vidya',
    description:
      'Open roles for engineers and mentors at Binary Vidya. The team is fully remote.',
    url: 'https://binaryvidya.com/careers',
    siteName: 'Binary Vidya',
    type: 'website',
  },
};

export default function CareersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
