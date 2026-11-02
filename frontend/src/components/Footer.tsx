'use client';

import React from 'react';
import Link from 'next/link';
import styles from './Footer.module.css';
import {
  Sparkles,
  ShieldCheck,
  Briefcase,
  Mail,
  Phone,
  MapPin,
  CreditCard,
  Lock,
  ArrowUp,
} from 'lucide-react';

export default function Footer() {
  const scrollToTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <footer className={styles.footer}>
      <div className={styles.footerWrapper}>
        <div className={styles.footerTopGrid}>
          {/* Brand Column */}
          <div className={styles.footerBrandCol}>
            <img
              src="/images/binary-vidya-icon-192.png?v=4"
              alt="Binary Vidya"
              className={styles.footerLogoImg}
            />
            <p className={styles.footerBrandDesc}>
              Live engineering training, a 2-month industrial internship and verifiable credentials, built with mentors from top product companies.
            </p>
            <div className={styles.footerContactList}>
              <div className={styles.footerContactItem}>
                <Mail size={14} color="#ea580c" />
                <span>support@binaryvidya.com</span>
              </div>
              <div className={styles.footerContactItem}>
                <Phone size={14} color="#ea580c" />
                <span>+91 98765 43210 / +91 80 4567 8900</span>
              </div>
              <div className={styles.footerContactItem}>
                <MapPin size={14} color="#ea580c" />
                <span>Outer Ring Road, Bellandur, Bengaluru, Karnataka 560103</span>
              </div>
            </div>
          </div>

          {/* Column 1: Programs & Tracks */}
          <div>
            <div className={styles.footerColTitle}>Programs</div>
            <ul className={styles.footerLinksList}>
              <li>
                <Link href="/training-and-internship">
                  <Sparkles size={12} color="#ea580c" /> Frontend Dev (Weekend)
                </Link>
              </li>
              <li>
                <Link href="/courses">Full-stack development</Link>
              </li>
              <li>
                <Link href="/courses">Data structures &amp; algorithms</Link>
              </li>
              <li>
                <Link href="/courses">Cloud &amp; DevOps</Link>
              </li>
              <li>
                <Link href="/courses">Applied AI</Link>
              </li>
              <li>
                <Link href="/courses">System design</Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Internships & Projects */}
          <div>
            <div className={styles.footerColTitle}>Internships</div>
            <ul className={styles.footerLinksList}>
              <li>
                <Link href="/training-and-internship">2-month free internship</Link>
              </li>
              <li>
                <Link href="/training-and-internship">Minor project: SaaS dashboard</Link>
              </li>
              <li>
                <Link href="/training-and-internship">Major project: cloud LMS</Link>
              </li>
              <li>
                <Link href="/training-and-internship">Live code reviews</Link>
              </li>
              <li>
                <Link href="/training-and-internship">GitHub portfolio</Link>
              </li>
              <li>
                <Link href="/training-and-internship">Weekend live classes</Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Credentials & Verification */}
          <div>
            <div className={styles.footerColTitle}>Credentials</div>
            <ul className={styles.footerLinksList}>
              <li>
                <Link href="/verify-certificate">
                  <ShieldCheck size={12} color="#ea580c" /> Verify Certificate Portal
                </Link>
              </li>
              <li>
                <Link href="/verify-certificate">Training certificate</Link>
              </li>
              <li>
                <Link href="/verify-certificate">Internship letter</Link>
              </li>
              <li>
                <Link href="/verify-certificate">Official Recommendation (LOR)</Link>
              </li>
              <li>
                <Link href="/verify-certificate">Excellence award</Link>
              </li>
              <li>
                <Link href="/verify-certificate">Add to LinkedIn</Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Careers & Mentorship */}
          <div>
            <div className={styles.footerColTitle}>Company</div>
            <ul className={styles.footerLinksList}>
              <li>
                <Link href="/careers">
                  <Briefcase size={12} color="#059669" /> We&apos;re Hiring (All Roles)
                </Link>
              </li>
              <li>
                <Link href="/careers">Become a mentor</Link>
              </li>
              <li>
                <Link href="/careers">Campus ambassadors</Link>
              </li>
              <li>
                <Link href="/careers">Hiring partners</Link>
              </li>
              <li>
                <Link href="/careers">Student stories</Link>
              </li>
              <li>
                <a href="mailto:careers@binaryvidya.com">Contact recruitment</a>
              </li>
            </ul>
          </div>

          {/* Column 5: Student Hub & Legal */}
          <div>
            <div className={styles.footerColTitle}>Students</div>
            <ul className={styles.footerLinksList}>
              <li>
                <Link href="/login">Sign in</Link>
              </li>
              <li>
                <Link href="/lms">My Learning</Link>
              </li>
              <li>
                <Link href="/profile">Profile &amp; settings</Link>
              </li>
              <li>
                <Link href="/terms">Terms</Link>
              </li>
              <li>
                <Link href="/privacy">Privacy</Link>
              </li>
              <li>
                <Link href="/refund">Refunds</Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Trust Badges Strip */}
        <div className={styles.footerTrustStrip}>
          <div className={styles.trustBadgeItem}>
            <ShieldCheck size={18} color="#ea580c" />
            <span>ISO 9001:2015 certified</span>
          </div>
          <div className={styles.trustBadgeItem}>
            <CreditCard size={18} color="#059669" />
            <span>Secure payments</span>
          </div>
          <div className={styles.trustBadgeItem}>
            <Lock size={18} color="#d97706" />
            <span>QR-verified credentials</span>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className={styles.footerBottomBar}>
          <div>
            &copy; {new Date().getFullYear()} Binary Vidya Technologies Pvt. Ltd. All rights reserved.
          </div>
          <div className={styles.footerBottomLinks}>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/security">Security</Link>
            <button onClick={scrollToTop} className={styles.backToTopBtn} type="button">
              <ArrowUp size={14} /> Back to top
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
