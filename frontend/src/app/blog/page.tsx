import type { Metadata } from 'next';
import Link from 'next/link';
import Footer from '../../components/Footer';
import { BLOG_POSTS, formatDate, readingMinutes } from '../../lib/blog';
import styles from '../../components/ContentPage.module.css';

export const metadata: Metadata = {
  title: 'Blog: Internships, Placements & Coding Roadmaps',
  description:
    'Practical advice for engineering students from working engineers: getting internships, DSA vs development, frontend roadmaps, project ideas and off-campus placements.',
  alternates: { canonical: 'https://binaryvidya.com/blog' },
  openGraph: {
    title: 'Binary Vidya Blog',
    description: 'Practical career and coding advice for engineering students, by engineers.',
    url: 'https://binaryvidya.com/blog',
    siteName: 'Binary Vidya',
    type: 'website',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Blog',
  name: 'Binary Vidya Blog',
  url: 'https://binaryvidya.com/blog',
  publisher: { '@type': 'Organization', name: 'Binary Vidya', url: 'https://binaryvidya.com' },
  blogPost: BLOG_POSTS.map((p) => ({
    '@type': 'BlogPosting',
    headline: p.title,
    url: `https://binaryvidya.com/blog/${p.slug}`,
    datePublished: p.date,
  })),
};

export default function BlogIndexPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className={styles.page}>
        <div className={`${styles.wrap} ${styles.wide}`}>
          <header className={styles.hero}>
            <p className={styles.kicker}>Blog</p>
            <h1 className={styles.title}>Notes from the mentor team</h1>
            <p className={styles.lead}>
              The advice we end up giving on counselling calls, written down: internships, placements, what to learn
              next. By engineers, for engineers.
            </p>
          </header>

          <div className={styles.postGrid}>
            {BLOG_POSTS.map((p, idx) => (
              <Link
                key={p.slug}
                href={`/blog/${p.slug}`}
                className={`${styles.postCard} ${idx === 0 ? styles.featured : ''}`}
              >
                <span>
                  <span className={styles.tag}>{p.tag}</span>
                </span>
                <h2>{p.title}</h2>
                <p>{p.description}</p>
                <span className={styles.postCardMeta}>
                  {formatDate(p.date)} · {readingMinutes(p.body)} min read
                </span>
              </Link>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
