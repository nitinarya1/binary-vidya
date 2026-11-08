'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Award, BookOpen, PlayCircle, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import styles from './AppBottomNav.module.css';

export default function AppBottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();

  // Do not render on CRM, Admin portals, or dedicated standalone forms which have no navigation
  if (
    !pathname ||
    pathname.startsWith('/sales') ||
    pathname.startsWith('/super-admin') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/get-counselling')
  ) {
    return null;
  }

  const isHome = pathname === '/';
  const isTraining = pathname.startsWith('/training-and-internship');
  const isCourses = pathname.startsWith('/courses');
  const isLMS = pathname.startsWith('/lms') || pathname.startsWith('/my-learning');
  const isProfile = pathname.startsWith('/profile') || pathname.startsWith('/login');

  const profileHref = user ? '/profile' : '/login';

  return (
    <nav className={styles.bottomNavContainer} aria-label="Main navigation">
      <div className={styles.bar}>
        <Link
          href="/"
          className={`${styles.navItem} ${isHome ? styles.activeItem : ''}`}
          aria-current={isHome ? 'page' : undefined}
          id="mobile-nav-home"
        >
          <div className={styles.iconWrap}>
            <Home size={19} strokeWidth={isHome ? 2.2 : 1.8} />
          </div>
          <span className={styles.label}>Home</span>
        </Link>

        <Link
          href="/training-and-internship"
          className={`${styles.navItem} ${isTraining ? styles.activeItem : ''}`}
          aria-current={isTraining ? 'page' : undefined}
          id="mobile-nav-internship"
        >
          <div className={styles.iconWrap}>
            <Award size={19} strokeWidth={isTraining ? 2.2 : 1.8} />
          </div>
          <span className={styles.label}>Internships</span>
        </Link>

        <Link
          href="/courses"
          className={`${styles.navItem} ${isCourses ? styles.activeItem : ''}`}
          aria-current={isCourses ? 'page' : undefined}
          id="mobile-nav-courses"
        >
          <div className={styles.iconWrap}>
            <BookOpen size={19} strokeWidth={isCourses ? 2.2 : 1.8} />
          </div>
          <span className={styles.label}>Courses</span>
        </Link>

        <Link
          href="/my-learning"
          className={`${styles.navItem} ${isLMS ? styles.activeItem : ''}`}
          aria-current={isLMS ? 'page' : undefined}
          id="mobile-nav-mylearning"
        >
          <div className={styles.iconWrap}>
            <PlayCircle size={19} strokeWidth={isLMS ? 2.2 : 1.8} />
          </div>
          <span className={styles.label}>My learning</span>
        </Link>

        <Link
          href={profileHref}
          className={`${styles.navItem} ${isProfile ? styles.activeItem : ''}`}
          aria-current={isProfile ? 'page' : undefined}
          id="mobile-nav-profile"
        >
          <div className={styles.iconWrap}>
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.name || 'User'}
                className={styles.avatar}
              />
            ) : (
              <User size={19} strokeWidth={isProfile ? 2.2 : 1.8} />
            )}
          </div>
          <span className={styles.label}>Profile</span>
        </Link>
      </div>
    </nav>
  );
}
