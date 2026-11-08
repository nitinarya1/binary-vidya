import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Footer from '../../../components/Footer';
import BlogBody from '../../../components/BlogBody';
import { BrandMark } from '../../../components/BrandLogo';
import { BLOG_AUTHOR, BLOG_POSTS, formatDate, getPost, readingMinutes } from '../../../lib/blog';
import styles from '../../../components/ContentPage.module.css';

const SITE = 'https://binaryvidya.com';

export const dynamicParams = false;

export function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const post = getPost(params.slug);
  if (!post) return {};
  const url = `${SITE}/blog/${post.slug}`;
  return {
    title: post.title,
    description: post.description,
    keywords: post.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: post.title,
      description: post.description,
      url,
      siteName: 'Binary Vidya',
      type: 'article',
      publishedTime: post.date,
      modifiedTime: post.updated || post.date,
      authors: [BLOG_AUTHOR.name],
      images: [{ url: `${SITE}/images/og-cover.png?v=1`, width: 1200, height: 630 }],
    },
    twitter: { card: 'summary_large_image', title: post.title, description: post.description },
  };
}

export default function BlogPostPage({ params }: { params: { slug: string } }) {
  const post = getPost(params.slug);
  if (!post) notFound();

  const url = `${SITE}/blog/${post.slug}`;
  const related = BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 3);

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.description,
      url,
      mainEntityOfPage: url,
      datePublished: post.date,
      dateModified: post.updated || post.date,
      keywords: post.keywords.join(', '),
      image: `${SITE}/images/og-cover.png?v=1`,
      author: { '@type': 'Organization', name: BLOG_AUTHOR.name, url: SITE },
      publisher: {
        '@type': 'Organization',
        name: 'Binary Vidya',
        logo: { '@type': 'ImageObject', url: `${SITE}/icons/bv-tile-512.png` },
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE}/blog` },
        { '@type': 'ListItem', position: 3, name: post.title, item: url },
      ],
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className={styles.page}>
        <div className={styles.wrap}>
          <header className={styles.hero}>
            <p className={styles.kicker}>
              <Link href="/blog">Blog</Link> / {post.tag}
            </p>
            <h1 className={styles.title}>{post.title}</h1>
            <p className={styles.lead}>{post.description}</p>
            <p className={styles.meta}>
              <span>{BLOG_AUTHOR.name}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={post.date}>{formatDate(post.date)}</time>
              <span aria-hidden="true">·</span>
              <span>{readingMinutes(post.body)} min read</span>
            </p>
          </header>

          <article className={styles.article}>
            <BlogBody body={post.body} noteClassName={styles.note} />
          </article>

          <div className={styles.authorBox}>
            <BrandMark size={40} />
            <p>
              <strong>{BLOG_AUTHOR.name}</strong>
              {BLOG_AUTHOR.bio}
            </p>
          </div>

          <div className={styles.cta}>
            <h2>Want a mentor to look at your plan?</h2>
            <p>Book a free 1-on-1 call. We&apos;ll look at where you are and suggest what to do next. No obligation.</p>
            <div className={styles.ctaActions}>
              <Link href="/get-counselling" className={styles.btn}>
                Book a free call
              </Link>
              <Link href="/skill-test" className={styles.ctaLink}>
                Or take the free skill test
              </Link>
            </div>
          </div>

          <nav className={styles.related} aria-label="More posts">
            <h2>Keep reading</h2>
            <ul>
              {related.map((p) => (
                <li key={p.slug}>
                  <Link href={`/blog/${p.slug}`}>{p.title}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </main>
      <Footer />
    </>
  );
}
