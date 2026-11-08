import React from 'react';
import Link from 'next/link';
import styles from './Footer.module.css';

const COLUMNS = [
  {
    title: 'Learn',
    links: [
      { href: '/training-and-internship', label: 'Training & internship' },
      { href: '/courses', label: 'Self-paced courses' },
      { href: '/placement-prep', label: 'Placement prep pack' },
      { href: '/skill-test', label: 'Free skill test' },
      { href: '/get-counselling', label: 'Free counselling' },
    ],
  },
  {
    title: 'Students',
    links: [
      { href: '/my-learning', label: 'My learning' },
      { href: '/verify-certificate', label: 'Verify a certificate' },
      { href: '/login', label: 'Sign in' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/careers', label: 'Careers' },
      { href: '/campus-ambassador', label: 'Student ambassadors' },
      { href: '/careers', label: 'Become a mentor' },
      { href: 'mailto:support@binaryvidya.com', label: 'Contact us' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerWrapper}>
        <div className={styles.footerTopGrid}>
          <div className={styles.footerBrandCol}>
            <img
              src="/images/binary-vidya-wordmark.png?v=5"
              alt="Binary Vidya"
              className={styles.footerLogoImg}
              loading="lazy"
            />
            <p className={styles.footerBrandDesc}>
              Weekend coding classes, a 2-month internship and certificates you can verify online.
            </p>
            <p className={styles.footerContact}>
              <a href="mailto:support@binaryvidya.com">support@binaryvidya.com</a>
              <br />
              Bellandur, Bengaluru 560103
            </p>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className={styles.footerColTitle}>{col.title}</p>
              <ul className={styles.footerLinksList}>
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.href.startsWith('mailto:') ? <a href={l.href}>{l.label}</a> : <Link href={l.href}>{l.label}</Link>}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className={styles.footerBottomBar}>
          <span>&copy; {new Date().getFullYear()} Binary Vidya Technologies Pvt. Ltd.</span>
          <nav aria-label="Legal" className={styles.footerLegal}>
            <Link href="/privacy-policy">Privacy policy</Link>
            <Link href="/terms">Terms of use</Link>
          </nav>
          <span>ISO 9001:2015 certified · Payments by Razorpay</span>
        </div>
      </div>
    </footer>
  );
}
