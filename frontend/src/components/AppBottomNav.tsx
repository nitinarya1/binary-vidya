'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Award, BookOpen, PlayCircle, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import styles from './AppBottomNav.module.css';

export default function AppBottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();

  // Do not render on CRM or Admin portals which have their own mobile dock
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
  const isProfile = pathname.startsWith('/profile') || pathname.startsWith('/login');

  const profileHref = user ? '/profile' : '/login';

  return (
    <nav className={styles.bottomNavContainer} aria-label="Mobile Navigation">
      <div className={styles.glassBar}>
        <Link
          href="/"
          className={`${styles.navItem} ${isHome ? styles.activeItem : ''}`}
          id="mobile-nav-home"
        >
          <div className={styles.iconWrap}>
            <Home size={19} strokeWidth={isHome ? 2.5 : 1.9} />
          </div>
          <span className={styles.label}>Home</span>
        </Link>

        <Link
          href="/training-and-internship"
          className={`${styles.navItem} ${isTraining ? styles.activeItem : ''}`}
          id="mobile-nav-internship"
        >
          <div className={styles.iconWrap}>
            <Award size={19} strokeWidth={isTraining ? 2.5 : 1.9} />
          </div>
          <span className={styles.label}>Programs</span>
        </Link>

        <Link
          href="/courses"
          className={`${styles.navItem} ${isCourses ? styles.activeItem : ''}`}
          id="mobile-nav-courses"
        >
          <div className={styles.iconWrap}>
            <BookOpen size={19} strokeWidth={isCourses ? 2.5 : 1.9} />
          </div>
          <span className={styles.label}>Courses</span>
        </Link>

        <Link
          href="/lms"
          className={`${styles.navItem} ${isLMS ? styles.activeItem : ''}`}
          id="mobile-nav-lms"
        >
          <div className={styles.iconWrap}>
            <PlayCircle size={19} strokeWidth={isLMS ? 2.5 : 1.9} />
          </div>
          <span className={styles.label}>Learning</span>
        </Link>

        <Link
          href="/verify-certificate"
          className={`${styles.navItem} ${isVerify ? styles.activeItem : ''}`}
          id="mobile-nav-verify"
        >
          <div className={styles.iconWrap}>
            <ShieldCheck size={19} strokeWidth={isVerify ? 2.5 : 1.9} />
          </div>
          <span className={styles.label}>Verify</span>
        </Link>

        <Link
          href={profileHref}
          className={`${styles.navItem} ${isProfile ? styles.activeItem : ''}`}
          id="mobile-nav-profile"
        >
          <div className={styles.iconWrap}>
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.name || 'User'}
                style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: isProfile ? '2px solid #2563eb' : '1.5px solid #cbd5e1'
                }}
              />
            ) : (
              <User size={19} strokeWidth={isProfile ? 2.5 : 1.9} />
            )}
          </div>
          <span className={styles.label}>{user ? 'Profile' : 'Profile'}</span>
        </Link>
      </div>
    </nav>
  );
}
