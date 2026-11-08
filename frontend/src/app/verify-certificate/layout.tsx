import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Verify a Certificate or Internship Letter',
  description:
    'Check a training certificate, 2-month internship letter or letter of recommendation issued by Binary Vidya Technologies using its certificate ID.',
  keywords: [
    'verify certificate',
    'certificate verification',
    'binary vidya certificate verification',
    'internship letter verification',
    'check student credential',
  ],
  alternates: {
    canonical: 'https://binaryvidya.com/verify-certificate',
  },
  openGraph: {
    title: 'Verify a Certificate | Binary Vidya',
    description:
      'Enter a certificate ID to see the official record for a Binary Vidya certificate or internship letter.',
    url: 'https://binaryvidya.com/verify-certificate',
    siteName: 'Binary Vidya',
    type: 'website',
  },
};

export default function VerifyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
