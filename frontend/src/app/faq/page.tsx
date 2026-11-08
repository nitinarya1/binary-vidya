import type { Metadata } from 'next';
import Link from 'next/link';
import Footer from '../../components/Footer';
import { FAQ_GROUPS, ALL_FAQS } from '../../lib/faqs';
import styles from '../../components/ContentPage.module.css';

export const metadata: Metadata = {
  title: 'FAQ: Fees, Internship, Certificates & Classes',
  description:
    'Answers to what students ask us most: fees, class timings, the 2-month internship, certificate verification, refunds and who runs Binary Vidya.',
  alternates: { canonical: 'https://binaryvidya.com/faq' },
  openGraph: {
    title: 'Frequently asked questions | Binary Vidya',
    description: 'Fees, class timings, the internship, certificates and refunds, answered plainly.',
    url: 'https://binaryvidya.com/faq',
    siteName: 'Binary Vidya',
    type: 'website',
  },
};

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: ALL_FAQS.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  },
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://binaryvidya.com' },
      { '@type': 'ListItem', position: 2, name: 'FAQ', item: 'https://binaryvidya.com/faq' },
    ],
  },
];

export default function FaqPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className={styles.page}>
        <div className={styles.wrap}>
          <header className={styles.hero}>
            <p className={styles.kicker}>Help</p>
            <h1 className={styles.title}>Questions students ask us</h1>
            <p className={styles.lead}>
              Collected from counselling calls and our support inbox. If yours isn&apos;t here, write to{' '}
              <a href="mailto:support@binaryvidya.com">support@binaryvidya.com</a> or{' '}
              <Link href="/get-counselling">book a free call</Link> with a mentor.
            </p>
            <nav className={styles.jump} aria-label="FAQ topics">
              {FAQ_GROUPS.map((g) => (
                <a key={g.id} href={`#${g.id}`}>
                  {g.title}
                </a>
              ))}
            </nav>
          </header>

          {/* <details> keeps every answer in the HTML, so search engines can read them too. */}
          {FAQ_GROUPS.map((g) => (
            <section key={g.id} id={g.id} className={styles.group} aria-labelledby={`${g.id}-title`}>
              <h2 id={`${g.id}-title`} className={styles.groupTitle}>
                {g.title}
              </h2>
              {g.items.map((f) => (
                <details key={f.q} className={styles.faqItem}>
                  <summary>
                    <h3>{f.q}</h3>
                  </summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </section>
          ))}

          <div className={styles.bottom}>
            <div className={styles.cta}>
              <h2>Still deciding?</h2>
              <p>
                Take the 15-minute skill test to see where you stand, or read what we write for students on the blog.
              </p>
              <div className={styles.ctaActions}>
                <Link href="/skill-test" className={styles.btn}>
                  Take the free skill test
                </Link>
                <Link href="/blog" className={styles.ctaLink}>
                  Read the blog
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
