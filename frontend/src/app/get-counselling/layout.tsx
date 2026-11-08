import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Apply for an Internship',
  description:
    'Apply for a Binary Vidya internship. Share your college, branch and preferred domain, and a program coordinator will call or WhatsApp you within 24 hours.',
  alternates: {
    canonical: 'https://binaryvidya.com/get-counselling',
  },
  openGraph: {
    title: 'Apply for an Internship | Binary Vidya',
    description:
      'Fill in a short form and a program coordinator will contact you within 24 hours.',
    url: 'https://binaryvidya.com/get-counselling',
    siteName: 'Binary Vidya',
    type: 'website',
  },
};

export default function CounsellingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
