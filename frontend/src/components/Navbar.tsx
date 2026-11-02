'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Award,
  BookOpen,
  PlayCircle,
  ShieldCheck,
  Briefcase,
  Menu,
  X,
  User as UserIcon,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NavratriTopBanner from './navratri/NavratriTopBanner';
import styles from './Navbar.module.css';

interface NavbarProps {
  currentTrackAction?: React.ReactNode;
}

export default function Navbar({ currentTrackAction }: NavbarProps) {
  const pathname = usePathname() || '';
  const { user, isLoading, isAdmin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bannerVisible, setBannerVisible] = useState(true);

  // Close mobile drawer on route change (unconditional hook)
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Lock body scroll when mobile menu is open (unconditional hook)
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  // Check Navratri banner dismissed state (unconditional hook)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const dismissed = sessionStorage.getItem('navratri_banner_dismissed') === 'true';
        if (dismissed) {
          setBannerVisible(false);
        }
      } catch (e) {
        // Ignore sessionStorage restrictions in incognito mode
      }
    }
  }, []);

  const handleDismissBanner = () => {
    setBannerVisible(false);
    try {
      sessionStorage.setItem('navratri_banner_dismissed', 'true');
    } catch (e) {
      // Ignore sessionStorage restrictions
    }
  };

  const isHomePage = pathname === '/';
  const showBanner = isHomePage && bannerVisible;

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
    { href: '/', label: 'Home', icon: Home, exact: true },
    { href: '/training-and-internship', label: 'Internships', icon: Award },
    { href: '/courses', label: 'Courses', icon: BookOpen },
    { href: '/my-learning', label: 'My Learning', icon: PlayCircle },
    { href: '/verify-certificate', label: 'Verify', icon: ShieldCheck },
    { href: '/careers', label: 'Careers', icon: Briefcase },
  ];

  const isLinkActive = (href: string, exact = false) => {
    if (exact) return pathname === href;
    return pathname?.startsWith(href);
  };

  return (
    <>
      <header className={styles.header} id="site-global-header" aria-label="Main Navigation">
        {showBanner && <NavratriTopBanner onDismiss={handleDismissBanner} />}
        <nav className={styles.navWrapper} id="site-global-navbar">
          {/* Brand Logo Lockup */}
          <Link href="/" className={styles.brandLink} title="Binary Vidya Home">
            <img
              src="/images/binary-vidya-icon.png?v=3"
              alt="Binary Vidya"
              width={32}
              height={32}
              style={{ height: '32px', width: 'auto', objectFit: 'contain', flexShrink: 0 }}
              className={styles.brandNavIcon}
            />
            <img
              src="/images/binary-vidya-wordmark.png?v=3"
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
              const active = isLinkActive(link.href, link.exact);
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`${styles.navItem} ${active ? styles.activeNavItem : ''}`}
                >
                  <Icon size={15} strokeWidth={active ? 2.4 : 1.9} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Right Action Controls */}
          <div className={styles.navActions}>
            {/* Contextual Action Button if provided (e.g. Enroll Now on details page) */}
            {currentTrackAction}

            {/* Quick Verify Certificate Pill */}
            <Link
              href="/verify-certificate"
              className={styles.verifyBtn}
              title="Verify Student Credentials"
              id="top-nav-verify"
            >
              <ShieldCheck size={14} />
              <span>Verify</span>
            </Link>

            {isLoading ? (
              <div style={{ width: '18px', height: '18px', borderRadius: '50%', border: '2px solid rgba(249,115,22,0.2)', borderTopColor: '#ea580c', animation: 'spin 1s linear infinite' }} />
            ) : user ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Link href="/my-learning" className={`${styles.myLearningBtn} ${styles.desktopOnly}`}>
                  <PlayCircle size={14} />
                  <span>My Learning</span>
                </Link>

                {isAdmin && (
                  <Link href="/super-admin" className={`${styles.adminBtn} ${styles.desktopOnly}`}>
                    <Sparkles size={13} />
                    <span>Admin</span>
                  </Link>
                )}

                <Link
                  href="/profile"
                  className={styles.profileBtn}
                  title="Profile Settings"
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Link href="/login" className={styles.signInBtn}>
                  Sign In
                </Link>
                <Link href="/login" className={`${styles.signUpBtn} ${styles.desktopOnly}`}>
                  Get Started
                </Link>
              </div>
            )}

            {/* Animated Hamburger Menu Button */}
            <button
              type="button"
              className={`${styles.hamburgerBtn} ${mobileOpen ? styles.hamburgerActive : ''}`}
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={mobileOpen ? 'Close Menu' : 'Open Navigation Menu'}
              aria-expanded={mobileOpen}
              id="mobile-hamburger-btn"
            >
              {mobileOpen ? <X size={20} className={styles.hamburgerIcon} /> : <Menu size={20} className={styles.hamburgerIcon} />}
            </button>
          </div>
        </nav>
      </header>

      {/* Stable spacer so all page layouts sit perfectly below the fixed white header */}
      <div className={showBanner ? styles.headerSpacerWithBanner : styles.headerSpacer} />

      {/* Mobile Drawer Backdrop */}
      <div
        className={`${styles.mobileDrawerOverlay} ${mobileOpen ? styles.mobileDrawerOverlayOpen : ''}`}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      {/* Animated Mobile Drawer Panel */}
      <aside
        className={`${styles.mobileDrawer} ${mobileOpen ? styles.mobileDrawerOpen : ''}`}
        aria-label="Mobile Navigation Menu"
      >
        <div className={styles.drawerHeader}>
          <Link href="/" className={styles.brandLink} onClick={() => setMobileOpen(false)}>
            <img
              src="/images/binary-vidya-icon.png?v=3"
              alt="Binary Vidya"
              width={32}
              height={32}
              style={{ height: '32px', width: 'auto', objectFit: 'contain', flexShrink: 0 }}
              className={styles.brandNavIcon}
            />
            <img
              src="/images/binary-vidya-wordmark.png?v=3"
              alt="Binary Vidya"
              width={130}
              height={18}
              style={{ height: '18px', width: 'auto', objectFit: 'contain', flexShrink: 0 }}
              className={styles.brandNavWordmark}
            />
          </Link>

          <button
            type="button"
            className={styles.drawerCloseBtn}
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className={styles.drawerContent}>
          {navLinks.map((link) => {
            const active = isLinkActive(link.href, link.exact);
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`${styles.drawerItem} ${active ? styles.drawerActiveItem : ''}`}
                onClick={() => setMobileOpen(false)}
              >
                <Icon size={18} color={active ? '#ea580c' : '#78716c'} strokeWidth={active ? 2.4 : 1.9} />
                <span>{link.label}</span>
              </Link>
            );
          })}

          <div className={styles.drawerDivider} />

          {user && (
            <>
              <Link
                href="/my-learning"
                className={styles.drawerItem}
                onClick={() => setMobileOpen(false)}
              >
                <PlayCircle size={18} color="#ea580c" />
                <span>My Learning Workspace</span>
              </Link>
              <Link
                href="/profile"
                className={styles.drawerItem}
                onClick={() => setMobileOpen(false)}
              >
                <UserIcon size={18} color="#78716c" />
                <span>Account Profile</span>
              </Link>
              {isAdmin && (
                <Link
                  href="/super-admin"
                  className={styles.drawerItem}
                  onClick={() => setMobileOpen(false)}
                >
                  <Sparkles size={18} color="#dc2626" />
                  <span>Admin Console</span>
                </Link>
              )}
            </>
          )}
        </div>

        <div className={styles.drawerFooter}>
          {user ? (
            <Link
              href="/my-learning"
              className={`${styles.drawerAuthBtn} ${styles.drawerPrimaryBtn}`}
              onClick={() => setMobileOpen(false)}
            >
              Go to My Learning
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className={`${styles.drawerAuthBtn} ${styles.drawerPrimaryBtn}`}
                onClick={() => setMobileOpen(false)}
              >
                Get Started
              </Link>
              <Link
                href="/login"
                className={`${styles.drawerAuthBtn} ${styles.drawerSecondaryBtn}`}
                onClick={() => setMobileOpen(false)}
              >
                Sign In
              </Link>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
