import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Careers at Binary Vidya | Join Our Tech & Mentorship Team',
  description:
    'Explore hiring opportunities at Binary Vidya. We are hiring mentors, full-stack software engineers, course instructors, and campus ambassadors.',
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
      'Join the team building India\'s premier tech learning academy. Explore openings for engineers and mentors.',
    url: 'https://binaryvidya.com/careers',
    siteName: 'Binary Vidya',
    type: 'website',
  },
};

export default function CareersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
