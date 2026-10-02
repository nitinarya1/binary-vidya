import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Verify Certificate & Internship Credentials | Binary Vidya',
  description:
    'Verify the authenticity of student training completion certificates and 2-month industrial internship letters issued by Binary Vidya Technologies.',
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
    title: 'Verify Certificate & Credentials | Binary Vidya',
    description:
      'Instant online verification for Binary Vidya course certificates and 2-month industrial internship completion letters.',
    url: 'https://binaryvidya.com/verify-certificate',
    siteName: 'Binary Vidya',
    type: 'website',
  },
};

export default function VerifyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
