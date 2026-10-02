import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Get Free Career Counselling & Technical Roadmap | Binary Vidya',
  description:
    'Schedule a free 1-on-1 personalized career consultation with senior software engineers. Get a custom learning roadmap tailored to your tech goals.',
  alternates: {
    canonical: 'https://binaryvidya.com/get-counselling',
  },
  openGraph: {
    title: 'Free Technical Career Counselling | Binary Vidya',
    description:
      'Book your free 1-on-1 personalized career guidance session with expert software engineers.',
    url: 'https://binaryvidya.com/get-counselling',
    siteName: 'Binary Vidya',
    type: 'website',
  },
};

export default function CounsellingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
