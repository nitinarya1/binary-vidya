'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useCrm } from '../../context/CrmContext';
import styles from './CrmSidebar.module.css';
import {
  LayoutDashboard,
  Phone,
  UserPlus,
  Users,
  LogOut,
  ChevronRight,
  ShieldCheck,
  User,
  Globe,
  ExternalLink,
  Trophy,
  Sparkles,
  Menu,
  X,
} from 'lucide-react';

interface NavItem {
  href: string;
  label: string;
  icon: any;
  exact?: boolean;
  adminOnly?: boolean;
  target?: string;
  badge?: string;
}

const navItems: NavItem[] = [
  { href: '/sales', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/sales/leads', label: 'Leads Calling', icon: Phone },
  { href: '/sales/leaderboard', label: 'Leaderboard', icon: Trophy },
  { href: '/sales/generate', label: 'Generate Lead', icon: UserPlus },
  { href: '/sales/domains', label: 'Internship Domains', icon: Sparkles },
  {
    href: '/get-counselling',
    label: 'Apply Internship (Public)',
    icon: Globe,
    target: '_blank',
    badge: 'Public',
  },
  { href: '/sales/team', label: 'Team', icon: Users, adminOnly: true },
];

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
      {/* Brand Header */}
      <div style={{ padding: '18px 16px 14px', borderBottom: '1px solid #f5f5f4' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link
            href="/sales"
            onClick={() => {
              if (isDrawer) setMobileOpen(false);
              if (onClose) onClose();
            }}
            style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '9px' }}
          >
            <Image
              src="/images/binary-vidya-icon-192.png?v=4"
              alt="Binary Vidya Icon"
              width={34}
              height={34}
              style={{ width: '34px', height: '34px', objectFit: 'contain' }}
              priority
            />
            <Image
              src="/images/binary-vidya-wordmark.png?v=4"
              alt="Binary Vidya"
              width={120}
              height={24}
              style={{ height: '20px', width: 'auto', objectFit: 'contain' }}
              priority
            />
          </Link>

          {isDrawer && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              style={{
                background: '#f5f5f4',
                border: 'none',
                borderRadius: '8px',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#78716c',
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* CRM Status Tag */}
        <div
          style={{
            marginTop: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#fafaf9',
            border: '1px solid #e7e5e4',
            padding: '3px 8px',
            borderRadius: '6px',
          }}
        >
          <span style={{ fontSize: '10px', fontWeight: 800, color: '#c2410c', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
            CRM Portal
          </span>
          <span style={{ fontSize: '9px', fontWeight: 700, color: '#059669', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
            Connected
          </span>
        </div>
      </div>

      {/* Agent Info */}
      {crmUser && (
        <div style={{ padding: '12px 14px', borderBottom: '1px solid #f5f5f4' }}>
          <div
            style={{
              background: 'linear-gradient(135deg, #fafaf9 0%, #f0fdf4 100%)',
              border: '1px solid #f5f5f4',
              borderRadius: '10px',
              padding: '9px 11px',
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
            }}
          >
            <div
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                background: '#ea580c',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {crmUser.role === 'super_admin' ? <ShieldCheck size={15} /> : <User size={15} />}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#1c1917',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {crmUser.name}
              </div>
              <div
                style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  color:
                    crmUser.role === 'super_admin'
                      ? '#ea580c'
                      : crmUser.department === 'CSM' || crmUser.salesTeam === 'CSM'
                      ? '#7c3aed'
                      : crmUser.department === 'Lead Generation' || crmUser.salesTeam === 'Lead Generation'
                      ? '#059669'
                      : '#ea580c',
                }}
              >
                {crmUser.role === 'super_admin'
                  ? 'Super Admin'
                  : crmUser.department === 'CSM' || crmUser.salesTeam === 'CSM'
                  ? 'CSM (Senior Sales)'
                  : crmUser.department === 'Lead Generation' || crmUser.salesTeam === 'Lead Generation'
                  ? 'Lead Generation'
                  : 'BDA'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <nav style={{ flex: 1, padding: '12px 10px', overflowY: 'auto' }}>
        <div
          style={{
            fontSize: '10px',
            fontWeight: 700,
            color: '#a8a29e',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            padding: '0 8px 8px',
          }}
        >
          Navigation
        </div>
        {filteredItems.map((item) => {
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              target={item.target}
              rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
              onClick={() => {
                if (isDrawer) setMobileOpen(false);
                if (onClose) onClose();
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '9px',
                padding: '9px 11px',
                borderRadius: '8px',
                marginBottom: '4px',
                background: active ? '#fafaf9' : 'transparent',
                color: active ? '#ea580c' : '#57534e',
                borderLeft: active ? '3px solid #ea580c' : '3px solid transparent',
                textDecoration: 'none',
                fontSize: '13px',
                fontWeight: active ? 700 : 500,
                transition: 'all 0.15s ease',
              }}
            >
              <item.icon size={15} color={active ? '#ea580c' : '#78716c'} />
              <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {item.label}
              </span>
              {item.badge && (
                <span
                  style={{
                    fontSize: '9px',
                    fontWeight: 700,
                    padding: '1px 6px',
                    borderRadius: '6px',
                    background: '#fafaf9',
                    color: '#ea580c',
                    border: '1px solid #e7e5e4',
                    letterSpacing: '0.02em',
                    textTransform: 'uppercase',
                  }}
                >
                  {item.badge}
                </span>
              )}
              {item.target === '_blank' ? (
                <ExternalLink size={12} color="#a8a29e" />
              ) : (
                active && <ChevronRight size={13} color="#ea580c" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div style={{ padding: '12px 14px', borderTop: '1px solid #f5f5f4' }}>
        <button
          type="button"
          onClick={handleLogout}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            padding: '9px 12px',
            borderRadius: '8px',
            background: '#fef2f2',
            color: '#dc2626',
            border: '1px solid #fee2e2',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: 700,
            transition: 'all 0.15s ease',
          }}
        >
          <LogOut size={14} />
          Sign Out
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* 1. Desktop Persistent Sidebar */}
      <aside className={styles.desktopSidebar}>
        {renderSidebarBody(false)}
      </aside>

      {/* 2. Mobile Sticky Header (< 1024px) */}
      <header className={styles.mobileTopBar}>
        <Link href="/sales" className={styles.mobileTopBrand}>
          <Image
            src="/images/binary-vidya-icon-192.png?v=4"
            alt="Binary Vidya"
            width={30}
            height={30}
            style={{ width: '30px', height: '30px', objectFit: 'contain' }}
            priority
          />
          <Image
            src="/images/binary-vidya-wordmark.png?v=4"
            alt="Binary Vidya"
            width={105}
            height={22}
            style={{ height: '18px', width: 'auto', objectFit: 'contain' }}
            priority
          />
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {crmUser && (
            <span
              style={{
                fontSize: '10.5px',
                fontWeight: 700,
                padding: '3px 8px',
                borderRadius: '6px',
                background: '#fafaf9',
                color: '#ea580c',
                border: '1px solid #e7e5e4',
                maxWidth: '120px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {crmUser.name.split(' ')[0]}
            </span>
          )}

          <button
            type="button"
            className={styles.mobileMenuBtn}
            onClick={() => setMobileOpen(true)}
            aria-label="Open CRM Menu"
          >
            <Menu size={18} />
          </button>
        </div>
      </header>

      {/* 3. Mobile Fixed Bottom Navigation Bar (< 1024px) */}
      <nav className={styles.mobileBottomNav}>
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
          <span>Calling</span>
        </Link>

        <Link
          href="/sales/generate"
          className={`${styles.mobileBottomNavItem} ${
            isActive('/sales/generate') ? styles.mobileBottomNavItemActive : ''
          }`}
        >
          <UserPlus size={18} />
          <span>+ Lead</span>
        </Link>

        <Link
          href="/sales/leaderboard"
          className={`${styles.mobileBottomNavItem} ${
            isActive('/sales/leaderboard') ? styles.mobileBottomNavItemActive : ''
          }`}
        >
          <Trophy size={18} />
          <span>Ranks</span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className={`${styles.mobileBottomNavItem}`}
        >
          <Menu size={18} />
          <span>Menu</span>
        </button>
      </nav>

      {/* 4. Mobile Drawer Overlay (< 1024px) */}
      {mobileOpen && (
        <>
          <div
            className={styles.mobileDrawerOverlay}
            onClick={() => setMobileOpen(false)}
          />
          <aside className={styles.mobileDrawerContent}>
            {renderSidebarBody(true)}
          </aside>
        </>
      )}
    </>
  );
};
