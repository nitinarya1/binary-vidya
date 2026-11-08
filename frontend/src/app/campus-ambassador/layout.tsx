import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Student Ambassador Program: Earn While You Study',
  description:
    'Become a Binary Vidya campus ambassador. Get your own referral code, earn 10% on every enrollment, and get a certificate and letter of recommendation.',
  alternates: { canonical: 'https://binaryvidya.com/campus-ambassador' },
  openGraph: {
    title: 'Student Ambassador Program | Binary Vidya',
    description: 'Represent Binary Vidya at your college. Earn, learn and get certified.',
    url: 'https://binaryvidya.com/campus-ambassador',
    siteName: 'Binary Vidya',
    type: 'website',
  },
};

export default function AmbassadorLayout({ children }: { children: React.ReactNode }) {
  return children;
}
