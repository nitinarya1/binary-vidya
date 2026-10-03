import type { Metadata, Viewport } from 'next';
import { Outfit, Plus_Jakarta_Sans } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { ClientProviders } from '../components/ClientProviders';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-heading',
  display: 'swap',
  preload: true,
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
  preload: true,
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#2563eb',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://binaryvidya.com'),
  applicationName: 'Binary Vidya',
  title: {
    default: 'Binary Vidya | Premier Learning, Courses & Training',
    template: '%s | Binary Vidya',
  },
  description: 'Master full-stack development, AI, data science and engineering with certified courses, live mentorship, and industrial training at Binary Vidya.',
  keywords: [
    'Binary Vidya',
    'BinaryVidya',
    'coding courses',
    'internship and training',
    'full stack development',
    'web development',
    'certificate verification',
    'online coding institute',
    'industrial training',
    'frontend development',
  ],
  alternates: {
    canonical: 'https://binaryvidya.com',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/images/binary-vidya-icon-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/images/binary-vidya-icon-96.png', sizes: '96x96', type: 'image/png' },
      { url: '/images/binary-vidya-icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/images/binary-vidya-icon.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  manifest: '/site.webmanifest',
  openGraph: {
    title: 'Binary Vidya | Premier Learning, Courses & Training',
    description: 'Learn and advance your technical craft with certified courses, 2-month internships, and live mentorship.',
    url: 'https://binaryvidya.com',
    siteName: 'Binary Vidya',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: 'https://binaryvidya.com/images/binary-vidya-logo.png',
        width: 1200,
        height: 630,
        alt: 'Binary Vidya Academy',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Binary Vidya | Premier Learning, Courses & Training',
    description: 'Master full-stack development, AI, and software engineering with certified courses and mentorship.',
    images: ['https://binaryvidya.com/images/binary-vidya-logo.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'google8c2e79bff899c330',
  },
};

import AppBottomNav from '../components/AppBottomNav';
import PageTransitionLoader from '../components/PageTransitionLoader';
import Navbar from '../components/Navbar';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${outfit.variable} ${plusJakartaSans.variable}`}>
      <head>
        {/* Favicon & Web App Icons */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/png" sizes="48x48" href="/images/binary-vidya-icon-48.png" />
        <link rel="icon" type="image/png" sizes="96x96" href="/images/binary-vidya-icon-96.png" />
        <link rel="icon" type="image/png" sizes="192x192" href="/images/binary-vidya-icon-192.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="shortcut icon" href="/favicon.ico" />
        <meta property="og:image" content="https://binaryvidya.com/images/binary-vidya-icon.png" />
        <meta property="og:logo" content="https://binaryvidya.com/images/binary-vidya-icon.png" />
        <meta name="apple-mobile-web-app-title" content="Binary Vidya" />

        {/* Official Razorpay Checkout SDK */}
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

        {/* 1. WebSite Schema (Informs Google Search of true Site Name & Search Action) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'Binary Vidya',
              alternateName: [
                'BinaryVidya',
                'Binary Vidya Academy',
                'Binary Vidya Technologies',
              ],
              url: 'https://binaryvidya.com',
              potentialAction: {
                '@type': 'SearchAction',
                target: {
                  '@type': 'EntryPoint',
                  urlTemplate: 'https://binaryvidya.com/courses?search={search_term_string}',
                },
                'query-input': 'required name=search_term_string',
              },
            }),
          }}
        />

        {/* 2. SiteNavigationElement & Sitelinks Schema (Enables Google Search Sitelinks) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'ItemList',
              name: 'Binary Vidya Primary Navigation & Sitelinks',
              itemListElement: [
                {
                  '@type': 'SiteNavigationElement',
                  position: 1,
                  name: 'Courses',
                  description: 'Browse Binary Vidya\'s certified online programming courses in Full-Stack, Web Development, DSA, and AI Engineering.',
                  url: 'https://binaryvidya.com/courses',
                },
                {
                  '@type': 'SiteNavigationElement',
                  position: 2,
                  name: 'Training & Internship',
                  description: 'Guaranteed 2-month industrial internship cohorts with live weekend training, production capstone projects, and 4 credentials.',
                  url: 'https://binaryvidya.com/training-and-internship',
                },
                {
                  '@type': 'SiteNavigationElement',
                  position: 3,
                  name: 'Login',
                  description: 'Sign in to your Binary Vidya student account to access video lessons, cohort resources, and certificates.',
                  url: 'https://binaryvidya.com/login',
                },
                {
                  '@type': 'SiteNavigationElement',
                  position: 4,
                  name: 'Verify Certificate',
                  description: 'Verify training completion certificates and 2-month industrial internship credential IDs issued by Binary Vidya.',
                  url: 'https://binaryvidya.com/verify-certificate',
                },
                {
                  '@type': 'SiteNavigationElement',
                  position: 5,
                  name: 'Careers',
                  description: 'Explore software developer openings, mentor roles, and tech opportunities at Binary Vidya.',
                  url: 'https://binaryvidya.com/careers',
                },
                {
                  '@type': 'SiteNavigationElement',
                  position: 6,
                  name: 'Free Career Counselling',
                  description: 'Schedule a free 1-on-1 personalized technical roadmap consultation with senior software engineers.',
                  url: 'https://binaryvidya.com/get-counselling',
                },
              ],
            }),
          }}
        />

        {/* 3. EducationalOrganization Schema */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'EducationalOrganization',
              name: 'Binary Vidya',
              legalName: 'Binary Vidya Technologies Pvt. Ltd.',
              url: 'https://binaryvidya.com',
              logo: 'https://binaryvidya.com/images/binary-vidya-icon.png',
              image: 'https://binaryvidya.com/images/binary-vidya-logo.png',
              description: 'India\'s premier modern technical academy providing industry-grade software engineering training, 2-month verified industrial internships, production project mentorship, and verifiable ISO-compliant credentials.',
              address: {
                '@type': 'PostalAddress',
                streetAddress: 'Outer Ring Road, Bellandur',
                addressLocality: 'Bengaluru',
                addressRegion: 'Karnataka',
                postalCode: '560103',
                addressCountry: 'IN',
              },
              contactPoint: {
                '@type': 'ContactPoint',
                telephone: '+91-9876543210',
                contactType: 'Customer Support',
                email: 'support@binaryvidya.com',
                availableLanguage: ['English', 'Hindi'],
              },
            }),
          }}
        />
      </head>
      <body>
        <ClientProviders>
          <Navbar />
          {children}
          <AppBottomNav />
        </ClientProviders>
      </body>
    </html>
  );
}
