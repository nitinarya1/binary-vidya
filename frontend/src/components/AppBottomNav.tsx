'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Award, BookOpen, PlayCircle, ShieldCheck } from 'lucide-react';
import styles from './AppBottomNav.module.css';

export default function AppBottomNav() {
  const pathname = usePathname();

  // Do not render on CRM, Admin, or Super Admin portals which have their own navigation
  if (
    !pathname ||
    pathname.startsWith('/sales') ||
    pathname.startsWith('/super-admin') ||
    pathname.startsWith('/admin')
  ) {
    return null;
  }

  const isHome = pathname === '/';
  const isTraining = pathname.startsWith('/training-and-internship');
  const isCourses = pathname.startsWith('/courses');
  const isLMS = pathname.startsWith('/lms') || pathname.startsWith('/my-learning');
  const isVerify = pathname.startsWith('/verify-certificate');

  return (
    <nav className={styles.bottomNavContainer} aria-label="Mobile Navigation">
      <div className={styles.glassBar}>
        <Link
          href="/"
          className={`${styles.navItem} ${isHome ? styles.activeItem : ''}`}
          id="mobile-nav-home"
        >
          <div className={styles.iconWrap}>
            <Home size={20} strokeWidth={isHome ? 2.5 : 1.9} />
          </div>
          <span className={styles.label}>Home</span>
        </Link>

        <Link
          href="/training-and-internship"
          className={`${styles.navItem} ${isTraining ? styles.activeItem : ''}`}
          id="mobile-nav-internship"
        >
          <div className={styles.iconWrap}>
            <Award size={20} strokeWidth={isTraining ? 2.5 : 1.9} />
          </div>
          <span className={styles.label}>Programs</span>
        </Link>

        <Link
          href="/courses"
          className={`${styles.navItem} ${isCourses ? styles.activeItem : ''}`}
          id="mobile-nav-courses"
        >
          <div className={styles.iconWrap}>
            <BookOpen size={20} strokeWidth={isCourses ? 2.5 : 1.9} />
          </div>
          <span className={styles.label}>Courses</span>
        </Link>

        <Link
          href="/lms"
          className={`${styles.navItem} ${isLMS ? styles.activeItem : ''}`}
          id="mobile-nav-lms"
        >
          <div className={styles.iconWrap}>
            <PlayCircle size={20} strokeWidth={isLMS ? 2.5 : 1.9} />
          </div>
          <span className={styles.label}>My Learning</span>
        </Link>

        <Link
          href="/verify-certificate"
          className={`${styles.navItem} ${isVerify ? styles.activeItem : ''}`}
          id="mobile-nav-verify"
        >
          <div className={styles.iconWrap}>
            <ShieldCheck size={20} strokeWidth={isVerify ? 2.5 : 1.9} />
          </div>
          <span className={styles.label}>Verify</span>
        </Link>
      </div>
    </nav>
  );
}
