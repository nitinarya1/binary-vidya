import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Placement Prep Pack: Mock Interviews & Resume Review',
  description:
    'Two mock interviews with working engineers, a resume and LinkedIn review, and 150 fresher interview questions with answers. Get placement-ready with Binary Vidya.',
  alternates: { canonical: 'https://binaryvidya.com/placement-prep' },
  openGraph: {
    title: 'Placement Prep Pack | Binary Vidya',
    description: 'Mock interviews, resume and LinkedIn review, and an interview question sheet.',
    url: 'https://binaryvidya.com/placement-prep',
    siteName: 'Binary Vidya',
    type: 'website',
  },
};

export default function PlacementPrepLayout({ children }: { children: React.ReactNode }) {
  return children;
}
