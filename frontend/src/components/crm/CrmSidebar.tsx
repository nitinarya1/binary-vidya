'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useCrm } from '../../context/CrmContext';
import styles from './CrmSidebar.module.css';
import { LayoutDashboard, Phone, UserPlus, ExternalLink, Trophy, Menu, X } from 'lucide-react';

interface NavItem {
  href: string;
  label: string;
  exact?: boolean;
  adminOnly?: boolean;
  target?: string;
}

const navItems: NavItem[] = [
  { href: '/sales', label: 'Dashboard', exact: true },
  { href: '/sales/leads', label: 'Leads', exact: false },
  { href: '/sales/leaderboard', label: 'Leaderboard' },
  { href: '/sales/generate', label: 'Add lead' },
  { href: '/sales/domains', label: 'Internship domains' },
  { href: '/sales/team', label: 'Team', adminOnly: true },
  { href: '/get-counselling', label: 'Public internship form', target: '_blank' },
];

function teamLabel(user: { role?: string; department?: string; salesTeam?: string }): string {
  if (user.role === 'super_admin') return 'Super admin';
  if (user.department === 'CSM' || user.salesTeam === 'CSM') return 'CSM (senior sales)';
  if (user.department === 'Lead Generation' || user.salesTeam === 'Lead Generation') return 'Lead generation';
  return 'BDA';
}

export const CrmSidebar: React.FC<{ onClose?: () => void }> = ({ onClose }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { crmUser, logout } = useCrm();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close mobile drawer on route navigation
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : Boolean(pathname?.startsWith(href));

  const handleLogout = async () => {
    await logout();
    router.push('/sales/login');
  };

  const filteredItems = navItems.filter(
    (item) => !item.adminOnly || crmUser?.role === 'super_admin'
  );

  const renderSidebarBody = (isDrawer = false) => (
    <>
      <div className={styles.brandRow}>
        <Link
          href="/sales"
          className={styles.brandLink}
          onClick={() => {
            if (isDrawer) setMobileOpen(false);
            if (onClose) onClose();
          }}
        >
          <Image
            src="/images/binary-vidya-icon-192.png?v=5"
            alt=""
            width={28}
            height={28}
            style={{ width: '28px', height: '28px', objectFit: 'contain' }}
            priority
          />
          <span className={styles.brandText}>
            <Image
              src="/images/binary-vidya-wordmark.png?v=5"
              alt="Binary Vidya"
              width={110}
              height={22}
              style={{ height: '18px', width: 'auto', objectFit: 'contain' }}
              priority
            />
            <span className={styles.brandSub}>Sales CRM</span>
          </span>
        </Link>

        {isDrawer && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            className={styles.iconBtn}
          >
            <X size={18} />
          </button>
        )}
      </div>

      {crmUser && (
        <div className={styles.userBox}>
          <div className={styles.userName}>{crmUser.name}</div>
          <div className={styles.userRole}>{teamLabel(crmUser)}</div>
        </div>
      )}

      <nav className={styles.nav} aria-label="CRM">
        {filteredItems.map((item) => {
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              target={item.target}
              rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                if (isDrawer) setMobileOpen(false);
                if (onClose) onClose();
              }}
              className={`${styles.navLink} ${active ? styles.navLinkActive : ''}`}
            >
              <span className={styles.navLabel}>{item.label}</span>
              {item.target === '_blank' && <ExternalLink size={13} aria-label="Opens in a new tab" />}
            </Link>
          );
        })}
      </nav>

      <div className={styles.footer}>
        <button type="button" onClick={handleLogout} className={styles.signOutBtn}>
          Sign out
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className={styles.desktopSidebar}>{renderSidebarBody(false)}</aside>

      {/* Mobile top bar (< 1024px) */}
      <header className={styles.mobileTopBar}>
        <Link href="/sales" className={styles.mobileTopBrand}>
          <Image
            src="/images/binary-vidya-icon-192.png?v=5"
            alt=""
            width={28}
            height={28}
            style={{ width: '28px', height: '28px', objectFit: 'contain' }}
            priority
          />
          <Image
            src="/images/binary-vidya-wordmark.png?v=5"
            alt="Binary Vidya"
            width={105}
            height={22}
            style={{ height: '18px', width: 'auto', objectFit: 'contain' }}
            priority
          />
        </Link>

        <div className={styles.mobileTopRight}>
          {crmUser && <span className={styles.mobileUser}>{crmUser.name.split(' ')[0]}</span>}
          <button
            type="button"
            className={styles.iconBtn}
            onClick={() => setMobileOpen(true)}
            aria-label="Open CRM menu"
          >
            <Menu size={18} />
          </button>
        </div>
      </header>

      {/* Mobile bottom tab bar (< 1024px) */}
      <nav className={styles.mobileBottomNav} aria-label="CRM shortcuts">
        <Link
          href="/sales"
          className={`${styles.mobileBottomNavItem} ${
            isActive('/sales', true) ? styles.mobileBottomNavItemActive : ''
          }`}
        >
          <LayoutDashboard size={18} />
          <span>Dashboard</span>
        </Link>

        <Link
          href="/sales/leads"
          className={`${styles.mobileBottomNavItem} ${
            isActive('/sales/leads') ? styles.mobileBottomNavItemActive : ''
          }`}
        >
          <Phone size={18} />
          <span>Leads</span>
        </Link>

        <Link
          href="/sales/generate"
          className={`${styles.mobileBottomNavItem} ${
            isActive('/sales/generate') ? styles.mobileBottomNavItemActive : ''
          }`}
        >
          <UserPlus size={18} />
          <span>Add lead</span>
        </Link>

        <Link
          href="/sales/leaderboard"
          className={`${styles.mobileBottomNavItem} ${
            isActive('/sales/leaderboard') ? styles.mobileBottomNavItemActive : ''
          }`}
        >
          <Trophy size={18} />
          <span>Ranking</span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className={styles.mobileBottomNavItem}
        >
          <Menu size={18} />
          <span>Menu</span>
        </button>
      </nav>

      {/* Mobile drawer (< 1024px) */}
      {mobileOpen && (
        <>
          <div className={styles.mobileDrawerOverlay} onClick={() => setMobileOpen(false)} />
          <aside className={styles.mobileDrawerContent}>{renderSidebarBody(true)}</aside>
        </>
      )}
    </>
  );
};
