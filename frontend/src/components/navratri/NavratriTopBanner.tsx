'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Sparkles, Copy, Check, X, Flame } from 'lucide-react';
import styles from './NavratriTopBanner.module.css';

// 24 vibrant Garba festive fairy lights
const LIGHT_COLORS = [
  { name: 'amber', color: '#f59e0b', glow: 'rgba(245, 158, 11, 0.95)', anim: styles.twinkle1 },
  { name: 'rose', color: '#f43f5e', glow: 'rgba(244, 63, 94, 0.95)', anim: styles.twinkle2 },
  { name: 'gold', color: '#fbbf24', glow: 'rgba(251, 191, 36, 0.95)', anim: styles.twinkle3 },
  { name: 'magenta', color: '#ec4899', glow: 'rgba(236, 72, 153, 0.95)', anim: styles.twinkle1 },
  { name: 'cyan', color: '#f59e0b', glow: 'rgba(245, 158, 11, 0.95)', anim: styles.twinkle2 },
  { name: 'emerald', color: '#10b981', glow: 'rgba(16, 185, 129, 0.95)', anim: styles.twinkle3 },
  { name: 'orange', color: '#f97316', glow: 'rgba(249, 115, 22, 0.95)', anim: styles.twinkle1 },
  { name: 'violet', color: '#a855f7', glow: 'rgba(168, 85, 247, 0.95)', anim: styles.twinkle2 },
];

interface NavratriTopBannerProps {
  onDismiss?: () => void;
}

export default function NavratriTopBanner({ onDismiss }: NavratriTopBannerProps) {
  const [copied, setCopied] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Check if dismissed in this session
    try {
      const isDismissed = sessionStorage.getItem('navratri_banner_dismissed');
      if (isDismissed === 'true') {
        setDismissed(true);
      }
    } catch (e) {
      // Ignore sessionStorage restrictions
    }
  }, []);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (navigator?.clipboard?.writeText) {
        navigator.clipboard.writeText('NAVRATRI100');
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = 'NAVRATRI100';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.warn('Clipboard write failed:', err);
    }
  };

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDismissed(true);
    try {
      sessionStorage.setItem('navratri_banner_dismissed', 'true');
    } catch (e) {
      // Ignore sessionStorage restrictions
    }
    if (onDismiss) onDismiss();
  };

  if (dismissed) return null;

  return (
    <div className={styles.bannerContainer} role="banner" aria-label="Navratri Special Offer">
      {/* Ambient festive lights backdrop glow */}
      <div className={styles.ambientGlow} />

      {/* Decorative Garba fairy lights garland hanging across the top */}
      <div className={styles.garbaLightsString} aria-hidden="true">
        {/* Curved hanging wire svg */}
        <svg className={styles.wireSvg} preserveAspectRatio="none" viewBox="0 0 1200 16">
          <path
            d="M0,4 Q 50,14 100,4 Q 150,14 200,4 Q 250,14 300,4 Q 350,14 400,4 Q 450,14 500,4 Q 550,14 600,4 Q 650,14 700,4 Q 750,14 800,4 Q 850,14 900,4 Q 950,14 1000,4 Q 1050,14 1100,4 Q 1150,14 1200,4"
            fill="none"
            stroke="rgba(255, 255, 255, 0.45)"
            strokeWidth="1.2"
          />
        </svg>

        {/* Array of glowing festive teardrop bulbs */}
        <div className={styles.bulbsRow}>
          {Array.from({ length: 24 }).map((_, idx) => {
            const item = LIGHT_COLORS[idx % LIGHT_COLORS.length];
            return (
              <div key={idx} className={`${styles.bulbItem} ${item.anim}`}>
                <div className={styles.bulbSocket} />
                <div
                  className={styles.bulbGlass}
                  style={{
                    backgroundColor: item.color,
                    boxShadow: `0 0 8px 2px ${item.glow}, 0 0 16px 4px ${item.glow}`,
                  }}
                >
                  <div className={styles.bulbFilament} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Banner Content */}
      <div className={styles.bannerContent}>
        {/* Left Festive Badge */}
        <div className={styles.festiveTag}>
          <span className={styles.diyaIcon}>🪔</span>
          <span className={styles.festiveTagText}>NAVRATRI UTSAV</span>
          <Sparkles size={13} className={styles.sparkleIcon} />
        </div>

        {/* Offer Message */}
        <div className={styles.offerMessage}>
          <span className={styles.offerHighlight}>FLAT ₹2,500 OFF</span>
          <span className={styles.offerDivider}>•</span>
          <span className={styles.offerScope}>On Everything (Courses &amp; Internships)</span>
        </div>

        {/* Coupon Code Pill with 1-Click Copy */}
        <div className={styles.couponWrapper}>
          <button
            type="button"
            className={`${styles.couponBtn} ${copied ? styles.couponCopied : ''}`}
            onClick={handleCopy}
            title="Click to copy coupon code NAVRATRI100"
          >
            <span className={styles.couponPrefix}>USE CODE:</span>
            <span className={styles.couponCode}>NAVRATRI100</span>
            {copied ? (
              <span className={styles.copiedBadge}>
                <Check size={12} strokeWidth={3} /> Copied!
              </span>
            ) : (
              <span className={styles.copyIconWrap}>
                <Copy size={12} />
              </span>
            )}
          </button>
        </div>

        {/* Claim Link */}
        <Link
          href="/training-and-internship?coupon=NAVRATRI100"
          className={styles.claimCta}
        >
          Claim Now <span className={styles.ctaArrow}>→</span>
        </Link>

        {/* Dismiss Button */}
        <button
          type="button"
          onClick={handleDismiss}
          className={styles.dismissBtn}
          title="Close announcement"
          aria-label="Dismiss banner"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
