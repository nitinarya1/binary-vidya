import { MetadataRoute } from 'next';
import { connectDB } from '../lib/db';
import { Course } from '../lib/models';
import { BLOG_POSTS } from '../lib/blog';

// Rebuilt at most once an hour, so new courses appear without a redeploy.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://binaryvidya.com';
  const currentDate = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/courses`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${baseUrl}/training-and-internship`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${baseUrl}/verify-certificate`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/careers`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/get-counselling`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    ...['/skill-test', '/placement-prep', '/campus-ambassador'].map((path) => ({
      url: `${baseUrl}${path}`,
      lastModified: currentDate,
      changeFrequency: 'weekly' as const,
      priority: 0.85,
    })),
    {
      url: `${baseUrl}/blog`,
      lastModified: new Date(BLOG_POSTS[0].updated || BLOG_POSTS[0].date),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    ...BLOG_POSTS.map((p) => ({
      url: `${baseUrl}/blog/${p.slug}`,
      lastModified: new Date(p.updated || p.date),
      changeFrequency: 'monthly' as const,
      priority: 0.75,
    })),
    {
      url: `${baseUrl}/faq`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    ...['/privacy-policy', '/terms'].map((path) => ({
      url: `${baseUrl}${path}`,
      lastModified: currentDate,
      changeFrequency: 'yearly' as const,
      priority: 0.3,
    })),
  ];

  try {
    await connectDB();
    const courses = await Course.find({ status: 'active' }).select('slug updatedAt').lean();
    const courseRoutes: MetadataRoute.Sitemap = courses.map((course: any) => ({
      url: `${baseUrl}/courses/${course.slug}`,
      lastModified: course.updatedAt ? new Date(course.updatedAt) : currentDate,
      changeFrequency: 'weekly',
      priority: 0.85,
    }));

    return [...staticRoutes, ...courseRoutes];
  } catch (err) {
    console.error('[Sitemap generation error]:', err);
    return staticRoutes;
  }
}
