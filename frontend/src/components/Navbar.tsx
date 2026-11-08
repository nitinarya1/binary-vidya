'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';
import styles from './Navbar.module.css';

interface NavbarProps {
  currentTrackAction?: React.ReactNode;
}

export default function Navbar({ currentTrackAction }: NavbarProps) {
  const pathname = usePathname() || '';
  const { user, isLoading, isAdmin } = useAuth();
  // Do not render public Navbar on specialized admin/sales/crm, get-counselling, or fullscreen LMS player pages
  const isExcluded =
    pathname.startsWith('/super-admin') ||
    pathname.startsWith('/sales') ||
    pathname.startsWith('/crm') ||
    pathname.startsWith('/live') ||
    pathname.startsWith('/my-learning/watch') ||
    pathname.startsWith('/get-counselling');

  // SAFE: All hooks have already executed before this early return!
  if (isExcluded) return null;

  const navLinks = [
    { href: '/training-and-internship', label: 'Internships' },
    { href: '/courses', label: 'Courses' },
    { href: '/skill-test', label: 'Free skill test' },
    { href: '/verify-certificate', label: 'Verify certificate' },
    { href: '/careers', label: 'Careers' },
    ...(user ? [{ href: '/my-learning', label: 'My learning' }] : []),
  ];

  const isLinkActive = (href: string) => pathname.startsWith(href);

  return (
    <>
      <header className={styles.header} id="site-global-header" aria-label="Main navigation">
        <nav className={styles.navWrapper} id="site-global-navbar">
          {/* Brand Logo Lockup */}
          <Link href="/" className={styles.brandLink} title="Binary Vidya Home">
            <img
              src="/images/binary-vidya-icon-192.png?v=5"
              alt="Binary Vidya"
              width={32}
              height={32}
              style={{ height: '32px', width: 'auto', objectFit: 'contain', flexShrink: 0 }}
              className={styles.brandNavIcon}
            />
            <img
              src="/images/binary-vidya-wordmark.png?v=5"
              alt="Binary Vidya"
              width={130}
              height={18}
              style={{ height: '18px', width: 'auto', objectFit: 'contain', flexShrink: 0 }}
              className={styles.brandNavWordmark}
            />
          </Link>

          {/* Desktop Navigation Links */}
          <div className={styles.navLinks}>
            {navLinks.map((link) => {
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`${styles.navItem} ${active ? styles.activeNavItem : ''}`}
                  aria-current={active ? 'page' : undefined}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Right Action Controls */}
          <div className={styles.navActions}>
            {/* Contextual Action Button if provided (e.g. Enroll Now on details page) */}
            {currentTrackAction}

            <ThemeToggle className={styles.themeBtn} />

            {isLoading ? (
              <div style={{ width: '18px', height: '18px', borderRadius: '50%', border: '2px solid rgba(249,115,22,0.2)', borderTopColor: '#ea580c', animation: 'spin 1s linear infinite' }} />
            ) : user ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {isAdmin && (
                  <Link href="/super-admin" className={`${styles.adminBtn} ${styles.desktopOnly}`}>
                    <span>Admin</span>
                  </Link>
                )}

                <Link
                  href="/profile"
                  className={styles.profileBtn}
                  title="Your profile"
                  id="top-nav-profile"
                >
                  <div className={styles.avatar}>
                    {user.avatar ? (
                      <img src={user.avatar} alt={user.name || 'User'} className={styles.avatarImg} />
                    ) : user.name ? (
                      user.name.charAt(0).toUpperCase()
                    ) : (
                      'U'
                    )}
                  </div>
                  <span className={styles.desktopOnly}>{user.name?.split(' ')[0] || 'Profile'}</span>
                </Link>
              </div>
            ) : (
              pathname !== '/login' && (
                <Link href="/login" className={styles.signUpBtn}>
                  Sign in
                </Link>
              )
            )}

          </div>
        </nav>
      </header>

      {/* Stable spacer so all page layouts sit perfectly below the fixed white header */}
      <div className={styles.headerSpacer} />

    </>
  );
}
