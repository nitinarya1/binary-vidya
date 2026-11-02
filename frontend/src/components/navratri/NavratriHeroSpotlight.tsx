'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Sparkles, Copy, Check, Tag, ArrowRight } from 'lucide-react';
import styles from './NavratriHeroSpotlight.module.css';

// Festive light colors for Garba string garland
const HERO_LIGHTS = [
  { color: '#fbbf24', glow: 'rgba(251, 191, 36, 0.9)', anim: styles.twinkle1 },
  { color: '#f43f5e', glow: 'rgba(244, 63, 94, 0.9)', anim: styles.twinkle2 },
  { color: '#ec4899', glow: 'rgba(236, 72, 153, 0.9)', anim: styles.twinkle3 },
  { color: '#f59e0b', glow: 'rgba(245, 158, 11, 0.9)', anim: styles.twinkle1 },
  { color: '#10b981', glow: 'rgba(16, 185, 129, 0.9)', anim: styles.twinkle2 },
  { color: '#f97316', glow: 'rgba(249, 115, 22, 0.9)', anim: styles.twinkle3 },
  { color: '#a855f7', glow: 'rgba(168, 85, 247, 0.9)', anim: styles.twinkle1 },
  { color: '#eab308', glow: 'rgba(234, 179, 8, 0.9)', anim: styles.twinkle2 },
];

export default function NavratriHeroSpotlight() {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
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

  return (
    <div className={styles.spotlightCard} id="navratri-offer-card">
      {/* Decorative Garba fairy lights hanging along the top */}
      <div className={styles.garbaLightsGarland} aria-hidden="true">
        <svg className={styles.wireSvg} preserveAspectRatio="none" viewBox="0 0 800 16">
          <path
            d="M0,3 Q 25,12 50,3 Q 75,12 100,3 Q 125,12 150,3 Q 175,12 200,3 Q 225,12 250,3 Q 275,12 300,3 Q 325,12 350,3 Q 375,12 400,3 Q 425,12 450,3 Q 475,12 500,3 Q 525,12 550,3 Q 575,12 600,3 Q 625,12 650,3 Q 675,12 700,3 Q 725,12 750,3 Q 775,12 800,3"
            fill="none"
            stroke="rgba(255, 255, 255, 0.4)"
            strokeWidth="1.2"
          />
        </svg>

        <div className={styles.bulbsContainer}>
          {Array.from({ length: 16 }).map((_, idx) => {
            const light = HERO_LIGHTS[idx % HERO_LIGHTS.length];
            return (
              <div key={idx} className={`${styles.bulbWrap} ${light.anim}`}>
                <div className={styles.socket} />
                <div
                  className={styles.bulb}
                  style={{
                    backgroundColor: light.color,
                    boxShadow: `0 0 10px 2px ${light.glow}, 0 0 20px 4px ${light.glow}`,
                  }}
                >
                  <div className={styles.filament} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Decorative Ambient Radiance */}
      <div className={styles.cardAura} />

      {/* Content Body */}
      <div className={styles.cardContent}>
        {/* Top Header Badge */}
        <div className={styles.badgeRow}>
          <span className={styles.festivePill}>
            <span className={styles.diya}>🪔</span>
            <span>SHUBH NAVRATRI UTSAV</span>
            <Sparkles size={13} className={styles.sparkle} />
          </span>
          <span className={styles.limitedPill}>
            <span className={styles.pulseDot} />
            Festive Offer Live
          </span>
        </div>

        {/* Title */}
        <h2 className={styles.headline}>
          Flat <span className={styles.goldText}>₹2,500 OFF</span> On Everything!
        </h2>

        {/* Subtitle */}
        <p className={styles.subtext}>
          Celebrate Garba season by supercharging your engineering career. Valid across all 2-Month Industrial Internships &amp; Professional Tech Courses.
        </p>

        {/* Coupon Box & Action Buttons */}
        <div className={styles.actionsRow}>
          {/* Coupon Voucher Pill */}
          <div className={styles.couponVoucher}>
            <div className={styles.voucherLabel}>
              <Tag size={12} />
              <span>COUPON CODE:</span>
            </div>
            <span className={styles.voucherCode}>NAVRATRI100</span>
            <button
              type="button"
              className={`${styles.copyButton} ${copied ? styles.copyButtonActive : ''}`}
              onClick={handleCopy}
              title="Copy NAVRATRI100 to clipboard"
            >
              {copied ? (
                <>
                  <Check size={13} strokeWidth={3} />
                  <span>Copied! 🎉</span>
                </>
              ) : (
                <>
                  <Copy size={13} />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>

          {/* Quick Action Links */}
          <div className={styles.linksGroup}>
            <Link
              href="/training-and-internship?coupon=NAVRATRI100"
              className={styles.internshipBtn}
            >
              Internships (₹2.5K Off) <ArrowRight size={14} />
            </Link>
            <a href="#courses" className={styles.coursesBtn}>
              Browse Courses
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
