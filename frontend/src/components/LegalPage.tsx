import React from 'react';
import Link from 'next/link';
import Footer from './Footer';
import styles from './LegalPage.module.css';

export const LEGAL_LINKS = [
  { href: '/privacy-policy', label: 'Privacy policy' },
  { href: '/terms', label: 'Terms of use' },
] as const;

export const COMPANY = {
  name: 'Binary Vidya Technologies Pvt. Ltd.',
  address: 'Bellandur, Bengaluru, Karnataka 560103, India',
  email: 'support@binaryvidya.com',
};

type Props = {
  title: string;
  updated: string;
  summary: string;
  path: (typeof LEGAL_LINKS)[number]['href'];
  children: React.ReactNode;
};

export default function LegalPage({ title, updated, summary, path, children }: Props) {
  return (
    <>
      <main className={styles.page}>
        <div className={styles.wrap}>
          <header className={styles.hero}>
            <h1 className={styles.title}>{title}</h1>
            <p className={styles.updated}>Last updated {updated}</p>
            <p className={styles.summary}>{summary}</p>
            <nav className={styles.related} aria-label="Policies">
              {LEGAL_LINKS.map((l) => (
                <Link key={l.href} href={l.href} aria-current={l.href === path ? 'page' : undefined}>
                  {l.label}
                </Link>
              ))}
            </nav>
          </header>

          <article className={styles.body}>
            {children}

            <div className={styles.contactBox}>
              <h2>Questions?</h2>
              <p>
                Write to <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>. We reply within 2 working days.
              </p>
              <p>
                {COMPANY.name}
                <br />
                {COMPANY.address}
              </p>
            </div>
          </article>
        </div>
      </main>
      <Footer />
    </>
  );
}
