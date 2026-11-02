import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://binaryvidya.com';

  return {
    rules: [
      {
        userAgent: '*',
        // Public, read-only APIs are allowed so Google can render course and program pages
        // (the more specific Allow wins over Disallow: /api).
        allow: ['/', '/api/courses', '/api/training-internship', '/api/thumbnail', '/api/certificates'],
        disallow: ['/super-admin', '/admin', '/sales', '/crm', '/api', '/profile', '/my-learning', '/lms', '/live', '/login'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
