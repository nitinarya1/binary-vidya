import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Outfit, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
// Public page styles ship in the initial stylesheet. Next.js 14 (React 18) draws a
// newly navigated page before its own CSS file has loaded, which caused a visible
// unstyled flash; preloading them here removes that per-navigation download.
import './home.module.css';
import './courses/courses.module.css';
import './courses/[slug]/course-detail.module.css';
import './courses/[slug]/checkout/checkout.module.css';
import './training-and-internship/training.module.css';
import './training-and-internship/checkout/checkout.module.css';
import './careers/careers.module.css';
import './verify-certificate/verify.module.css';
import './login/login.module.css';
import './my-learning/my-learning.module.css';
import './profile/profile.module.css';
import '../components/Footer.module.css';
import '../components/BinaryLoadingCircle.module.css';
import { ClientProviders } from '../components/ClientProviders';
import RevealOnScroll from '../components/RevealOnScroll';

// Self-hosted at build time: no render-blocking request to Google Fonts.
const outfit = Outfit({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-outfit',
});
const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-jakarta',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#ffffff',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://binaryvidya.com'),
  applicationName: 'Binary Vidya',
  title: {
    default: 'Binary Vidya | Coding Courses, Training & Internships',
    template: '%s | Binary Vidya',
  },
  description: 'Weekend coding classes, self-paced courses and a 2-month internship with mentor code reviews. Certificates can be verified online.',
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
  // New file paths (not just a ?v= bump) so Google re-fetches the logo instead of reusing
  // a cached one: bv-tile-* is the "bv tick" tile from public/brand/logo.svg. Google wants square icons, multiples of 48px.
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/icons/bv-tile-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/icons/bv-tile-96.png', sizes: '96x96', type: 'image/png' },
      { url: '/icons/bv-tile-144.png', sizes: '144x144', type: 'image/png' },
      { url: '/icons/bv-tile-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/bv-tile-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: 'Binary Vidya | Weekend Coding Classes & 2-Month Internship',
    description: 'Live weekend coding classes, a 2-month internship with mentor code reviews, and certificates you can verify online.',
    url: 'https://binaryvidya.com',
    siteName: 'Binary Vidya',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: 'https://binaryvidya.com/images/og-cover.png?v=1',
        width: 1200,
        height: 630,
        alt: 'Binary Vidya: weekend coding classes, then a real 2-month internship',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Binary Vidya | Weekend Coding Classes & 2-Month Internship',
    description: 'Live weekend coding classes, a 2-month internship with mentor code reviews, and certificates you can verify online.',
    images: ['https://binaryvidya.com/images/og-cover.png?v=1'],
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
import Navbar from '../components/Navbar';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${outfit.variable} ${jakarta.variable}`} suppressHydrationWarning>
      <head>
        {/* Applies the saved theme before first paint. Light is the default. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('bv-theme')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}`,
          }}
        />
      </head>
      <body>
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
                {
                  '@type': 'SiteNavigationElement',
                  position: 7,
                  name: 'Blog',
                  description: 'Practical advice on internships, placements and coding roadmaps from working engineers.',
                  url: 'https://binaryvidya.com/blog',
                },
                {
                  '@type': 'SiteNavigationElement',
                  position: 8,
                  name: 'FAQ',
                  description: 'Answers about fees, classes, the internship, certificates and refunds.',
                  url: 'https://binaryvidya.com/faq',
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
              logo: {
                '@type': 'ImageObject',
                url: 'https://binaryvidya.com/icons/bv-tile-512.png',
                width: 512,
                height: 512,
              },
              image: 'https://binaryvidya.com/images/og-cover.png?v=1',
              slogan: 'By engineers, for engineers',
              description: 'Bengaluru coding institute founded by NIT alumni, running live weekend classes, self-paced courses and a 2-month internship with mentor code reviews. Certificates carry an ID and QR code for online verification.',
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
                contactType: 'Customer Support',
                email: 'support@binaryvidya.com',
                availableLanguage: ['English', 'Hindi'],
              },
            }),
          }}
        />

        <ClientProviders>
          <Navbar />
          {children}
          <AppBottomNav />
          <RevealOnScroll />
        </ClientProviders>
      </body>
    </html>
  );
}
