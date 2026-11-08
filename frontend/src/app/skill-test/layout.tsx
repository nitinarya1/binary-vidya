import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Free Skill Test for Students: Frontend, Backend, Python, DSA',
  description:
    'Take a free 15-minute skill test in Frontend, Backend, Python or Aptitude & DSA. See your score instantly and unlock up to 30% off Binary Vidya programs.',
  alternates: { canonical: 'https://binaryvidya.com/skill-test' },
  openGraph: {
    title: 'Free Skill Test | Binary Vidya',
    description: 'A free 15-minute test. Get your score and up to 30% off.',
    url: 'https://binaryvidya.com/skill-test',
    siteName: 'Binary Vidya',
    type: 'website',
  },
};

export default function SkillTestLayout({ children }: { children: React.ReactNode }) {
  return children;
}
