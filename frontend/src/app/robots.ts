import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://binaryvidya.com';

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/super-admin', '/admin', '/sales', '/api'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
