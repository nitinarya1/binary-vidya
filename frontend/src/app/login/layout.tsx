import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Login to Student Learning Portal | Binary Vidya',
  description:
    'Sign in to your Binary Vidya student account to access enrolled courses, live classroom sessions, lecture recordings, assignments, and certificates.',
  alternates: {
    canonical: 'https://binaryvidya.com/login',
  },
  openGraph: {
    title: 'Login | Binary Vidya Student Portal',
    description:
      'Sign in to access your enrolled courses, live classroom sessions, and certificates.',
    url: 'https://binaryvidya.com/login',
    siteName: 'Binary Vidya',
    type: 'website',
  },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
