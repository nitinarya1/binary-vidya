import type { Metadata } from 'next';

// Personal / checkout page: keep it out of search results.
export const metadata: Metadata = { title: 'Your profile', robots: { index: false, follow: false } };

export default function NoIndexLayout({ children }: { children: React.ReactNode }) {
  return children;
}
