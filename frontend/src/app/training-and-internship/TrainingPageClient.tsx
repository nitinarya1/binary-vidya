'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useRouter, useSearchParams } from 'next/navigation';
import confetti from 'canvas-confetti';
import { useAuth } from '../../context/AuthContext';
import { AuthModal } from '../../components/AuthModal';
import Footer from '../../components/Footer';
import Navbar from '../../components/Navbar';
import BinaryLoadingCircle from '../../components/BinaryLoadingCircle';
import styles from './training.module.css';
import {
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Award,
  FileText,
  Briefcase,
  Sparkles,
  Code,
  Layers,
  Zap,
  Laptop,
  ArrowRight,
  X,
  Printer,
  BookOpen,
  Search,
  Filter,
  Check,
  Boxes,
  GraduationCap,
  Clock,
  ChevronRight,
  Star,
  ExternalLink,
} from 'lucide-react';

// Safely loads official Razorpay Checkout SDK
const ensureRazorpayLoaded = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if ((window as any).Razorpay) return resolve(true);

    const existingScript = document.getElementById('razorpay-checkout-sdk');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(true));
      return;
    }

    const script = document.createElement('script');
    script.id = 'razorpay-checkout-sdk';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

interface PaymentReceiptData {
  paymentId: string;
  orderId: string;
  amount: number;
  courseTitle: string;
  userEmail: string;
  date: string;
}

function TrainingAndInternshipContent({ initialPrograms }: { initialPrograms: any[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedSlug = searchParams?.get('program') || '';
  const { user } = useAuth();

  // Dynamic Programs from Database
  // Programs arrive pre-rendered from the server, so the page appears complete
  // instead of showing a spinner and then jumping when data loads.
  const findProgram = (list: any[]) =>
    requestedSlug ? list.find((p: any) => p.slug === requestedSlug || p.id === requestedSlug) || null : null;
  const [programs, setPrograms] = useState<any[]>(initialPrograms);
  const [selectedProgram, setSelectedProgram] = useState<any | null>(() => findProgram(initialPrograms));
  const [loading, setLoading] = useState(initialPrograms.length === 0);

  // Filters & Search
  const [activeFilter, setActiveFilter] = useState<'all' | 'internship' | 'training' | 'bootcamp'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Curriculum section tab
  const [activeSectionTab, setActiveSectionTab] = useState<'all' | '1' | '2' | '3'>('all');

  // Auth & Payment states
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingProgramForEnroll, setPendingProgramForEnroll] = useState<any | null>(null);
  const [paymentStep, setPaymentStep] = useState<'idle' | 'initiating' | 'verifying' | 'success' | 'failed'>('idle');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentReceipt, setPaymentReceipt] = useState<PaymentReceiptData | null>(null);

  // Fetch all training & internship programs updated by Super Admin
  useEffect(() => {
    let isMounted = true;

    async function loadPrograms() {
      // Server data is already here: just apply the ?program= selection.
      if (initialPrograms.length > 0) {
        setSelectedProgram(findProgram(initialPrograms));
        return;
      }
      try {
        setLoading(true);
        const res = await fetch('/api/training-internship', { cache: 'no-store' });
        const data = await res.json();

        if (data.success && isMounted) {
          const list = data.programs || [];
          setPrograms(list);

          // Select matching slug only if provided in URL
          if (requestedSlug) {
            const found = list.find((p: any) => p.slug === requestedSlug || p.id === requestedSlug);
            setSelectedProgram(found || null);
          } else {
            setSelectedProgram(null);
          }
        }
      } catch (err) {
        console.error('Failed to load training programs:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadPrograms();
    ensureRazorpayLoaded();

    return () => {
      isMounted = false;
    };
  }, [requestedSlug]);

  // Filtered Programs list
  const filteredPrograms = useMemo(() => {
    return programs.filter((p) => {
      const matchType = activeFilter === 'all' || p.type === activeFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        p.title?.toLowerCase().includes(q) ||
        p.track?.toLowerCase().includes(q) ||
        p.domain?.toLowerCase().includes(q) ||
        p.subtitle?.toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [programs, activeFilter, searchQuery]);

  // Trigger authentic Razorpay payment for a specific program
  const triggerRazorpayPayment = useCallback(
    async (currentUser: any, targetProgram: any) => {
      if (!targetProgram) return;

      try {
        setPaymentStep('initiating');
        setPaymentError(null);

        const loaded = await ensureRazorpayLoaded();
        if (!loaded || typeof (window as any).Razorpay === 'undefined') {
          throw new Error("Couldn't load payments. Check your connection and try again.");
        }

        const priceToPay = targetProgram.pricing?.trainingPrice !== undefined ? targetProgram.pricing.trainingPrice : 2400;

        // Create official Razorpay Order
        const res = await fetch('/api/payment/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            courseId: targetProgram.slug || targetProgram.id,
            userEmail: currentUser.email,
            userName: currentUser.name || 'Student',
            userId: currentUser.id || '',
          }),
        });

        const orderData = await res.json();
        if (!orderData.success || !orderData.orderId) {
          throw new Error(orderData.message || "We couldn't start your payment. Try again.");
        }

        const razorpayKey =
          orderData.keyId ||
          process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
          'rzp_test_Td7SsGbdScfViP';

        const options: any = {
          key: razorpayKey,
          amount: orderData.amount,
          currency: orderData.currency || 'INR',
          name: 'Binary Vidya',
          description: targetProgram.title,
          image: 'https://binaryvidya.com/logo.png',
          order_id: orderData.orderId,
          handler: async function (response: any) {
            setPaymentStep('verifying');
            try {
              const verifyRes = await fetch('/api/payment/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                  paymentMethod: 'razorpay_gateway',
                }),
              });

              const verifyData = await verifyRes.json();
              if (verifyData.success) {
                setPaymentReceipt({
                  paymentId: response.razorpay_payment_id,
                  orderId: response.razorpay_order_id,
                  amount: priceToPay,
                  courseTitle: targetProgram.title,
                  userEmail: currentUser.email,
                  date: new Date().toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }),
                });
                setPaymentStep('success');

                try {
                  confetti({
                    particleCount: 150,
                    spread: 80,
                    origin: { y: 0.6 },
                  });
                } catch (cErr) {}
              } else {
                setPaymentStep('failed');
                setPaymentError(verifyData.message || "We couldn't verify your payment.");
              }
            } catch (err: any) {
              setPaymentStep('failed');
              setPaymentError(err.message || 'Payment verification failed. Try again.');
            }
          },
          prefill: {
            name: currentUser.name || '',
            email: currentUser.email || '',
            contact: currentUser.phone || '9999999999',
          },
          notes: {
            program: targetProgram.title,
            slug: targetProgram.slug,
            track: targetProgram.track,
            weekendBatch: 'Cohort 2026',
            internshipIncluded: 'Free 2-Month Industrial Internship',
          },
          theme: {
            color: '#ea580c',
          },
          modal: {
            ondismiss: function () {
              setPaymentStep('idle');
            },
            confirm_close: true,
          },
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.on('payment.failed', function (resp: any) {
          setPaymentStep('failed');
          setPaymentError(resp.error?.description || 'Your payment was declined or cancelled.');
        });
        rzp.open();
      } catch (err: any) {
        setPaymentStep('failed');
        setPaymentError(err.message || "Couldn't open the payment window. Try again.");
      }
    },
    []
  );

  const handleEnrollClick = (progToEnroll?: any) => {
    const target = progToEnroll || selectedProgram;
    const targetSlug = target?.slug || target?.id || 'frontend-developer-training-internship';
    router.push(`/training-and-internship/checkout?slug=${encodeURIComponent(targetSlug)}`);
  };

  const handleAuthSuccess = (authenticatedUser: any) => {
    setShowAuthModal(false);
    if (pendingProgramForEnroll) {
      triggerRazorpayPayment(authenticatedUser, pendingProgramForEnroll);
      setPendingProgramForEnroll(null);
    } else if (selectedProgram) {
      triggerRazorpayPayment(authenticatedUser, selectedProgram);
    }
  };

  const scrollToCurriculum = (prog: any) => {
    setSelectedProgram(prog);
    if (prog) {
      setSelectedProgram(prog);
    }
    setTimeout(() => {
      const element = document.getElementById('curriculum-deepdive');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  const currentProg = selectedProgram;

  return (
    <div className={styles.container}>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      {/* HERO SECTION */}
      <header className={styles.hero}>
        <div className={styles.heroContent}>
          {/* Pill Badges */}
          <div className={styles.pillGroup}>
            <span className={styles.badgeTrack}>
              <Code size={14} color="#fbbf24" /> Industry-certified programs
            </span>
            <span className={styles.badgeWeekend}>
              <Calendar size={14} color="#059669" /> Live weekend classes (Sat &amp; Sun)
            </span>
            <span className={styles.badgeFreeInternship}>
              <Sparkles size={14} color="#ea580c" /> 2-month internship, 100% free
            </span>
          </div>

          <h1 className={styles.heroTitle}>
            Industrial training &amp; <br />
            <span className={styles.heroGradientText}>a 2-month industrial internship</span>
          </h1>

          <p className={styles.heroSubtitle}>
            Learn from mentors in live weekend sessions, build a Minor and a Major portfolio project, and finish a verified 2-month industrial internship with 4 accredited credentials.
          </p>

          {/* Key Stats Row */}
          <div className={styles.statsRow}>
            <div className={styles.statCard}>
              <div className={styles.statValue}>{programs.length || 3}+ tracks</div>
              <div className={styles.statLabel}>Programs available</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statValue}>Weekend</div>
              <div className={styles.statLabel}>Live classes (Sat &amp; Sun)</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statValue}>2 months</div>
              <div className={styles.statLabel}>Hands-on internship</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statValue}>4 credentials</div>
              <div className={styles.statLabel}>LOR + verification badges</div>
            </div>
          </div>
        </div>
      </header>

      {/* =========================================================================
          CATALOG SECTION: ALL INTERNSHIPS & TRAININGS UPDATED BY SUPER ADMIN
          ========================================================================= */}
      <section className={styles.catalogSection}>
        <div className={styles.catalogHeader}>
          <span className={styles.catalogBadge}>
            <GraduationCap size={15} /> Active programs ({filteredPrograms.length})
          </span>
          <h2 className={styles.catalogTitle}>Explore training &amp; internships</h2>
          <p className={styles.catalogSubtitle}>
            Every program includes live weekend classes, capstone projects and an industrial certificate.
          </p>
        </div>

        {/* Filter Tabs & Real-Time Search */}
        <div className={styles.catalogControls}>
          <div className={styles.catalogTabs}>
            <button
              onClick={() => setActiveFilter('all')}
              className={`${styles.catalogTabBtn} ${activeFilter === 'all' ? styles.catalogTabBtnActive : ''}`}
            >
              All programs ({programs.length})
            </button>
            <button
              onClick={() => setActiveFilter('internship')}
              className={`${styles.catalogTabBtn} ${activeFilter === 'internship' ? styles.catalogTabBtnActive : ''}`}
            >
              Internships
            </button>
            <button
              onClick={() => setActiveFilter('training')}
              className={`${styles.catalogTabBtn} ${activeFilter === 'training' ? styles.catalogTabBtnActive : ''}`}
            >
              Trainings
            </button>
            <button
              onClick={() => setActiveFilter('bootcamp')}
              className={`${styles.catalogTabBtn} ${activeFilter === 'bootcamp' ? styles.catalogTabBtnActive : ''}`}
            >
              Bootcamps
            </button>
          </div>

          <div className={styles.catalogSearchWrap}>
            <Search size={15} className={styles.catalogSearchIcon} />
            <input
              type="text"
              placeholder="Search by track, domain or title"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.catalogSearchInput}
            />
          </div>
        </div>

        {/* Program Cards Grid */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 20px' }}>
            <BinaryLoadingCircle fullscreen={false} size={42} text="Loading programs…" />
          </div>
        ) : filteredPrograms.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', background: '#ffffff', borderRadius: '16px', border: '1px dashed #d6d3d1' }}>
            <GraduationCap size={44} color="#a8a29e" style={{ marginBottom: '12px' }} />
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#292524', margin: '0 0 6px' }}>No programs found</h3>
            <p style={{ fontSize: '14px', color: '#78716c', margin: 0 }}>
              Try a different search or filter.
            </p>
          </div>
        ) : (
          <div className={styles.catalogGrid}>
            {filteredPrograms.map((prog) => {
              const isSelected = selectedProgram && (selectedProgram.id === prog.id || selectedProgram.slug === prog.slug);
              const trainingPrice = prog.pricing?.trainingPrice !== undefined ? prog.pricing.trainingPrice : 2400;
              const originalPrice = prog.pricing?.originalPrice !== undefined ? prog.pricing.originalPrice : 7999;
              const discountPct = prog.pricing?.discountPercentage || Math.round((1 - (trainingPrice / originalPrice)) * 100) || 70;

              return (
                <div
                  key={prog.id || prog.slug}
                  className={`${styles.progCard} ${isSelected ? styles.progCardSelected : ''}`}
                  onClick={() => {
                    setSelectedProgram(prog);
                    router.push(`/training-and-internship?program=${prog.slug || prog.id}#curriculum-deepdive`);
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  {isSelected && (
                    <div className={styles.progActiveIndicator}>
                      <Check size={11} /> Viewing
                    </div>
                  )}

                  {/* Program Thumbnail Image or Modern Tech Fallback */}
                  <div className={styles.progThumbBox}>
                    {prog.thumbnail ? (
                      <img
                        src={prog.thumbnail}
                        loading="lazy"
                        decoding="async"
                        alt={prog.title}
                        className={styles.progThumbImg}
                      />
                    ) : (
                      <div className={styles.progThumbFallback}>
                        <div className={styles.progThumbFallbackIcon}>
                          <Code size={22} />
                        </div>
                        <span style={{ fontSize: '13px', fontWeight: 800, color: '#e7e5e4', letterSpacing: '-0.01em' }}>
                          {prog.track || prog.domain || 'Engineering track'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Card Content */}
                  <div className={styles.progCardBody}>
                    <h3 className={styles.progCardTitle} title={prog.title}>
                      {prog.title}
                    </h3>
                    <p className={styles.progCardSubtitle} title={prog.subtitle || prog.title}>
                      {prog.subtitle || 'Hands-on training, Minor and Major industry projects, and verified credentials.'}
                    </p>

                    {/* Schedule & Duration Info */}
                    <div className={styles.progCardMetaRow}>
                      <div className={styles.progCardMetaItem}>
                        <Calendar size={14} color="#059669" />
                        <span>{prog.schedule?.badge || 'Live weekend batches'}</span>
                      </div>
                      <div className={styles.progCardMetaItem}>
                        <Clock size={14} color="#ea580c" />
                        <span>{prog.rawDuration || prog.duration?.total || '2-month internship + training'}</span>
                      </div>
                    </div>

                    {/* Price Block */}
                    <div className={styles.progCardPriceBlock}>
                      <div>
                        <div style={{ fontSize: '11px', color: '#78716c', fontWeight: 600 }}>Tuition bundle</div>
                        <span className={styles.progCardPriceVal}>₹{trainingPrice.toLocaleString('en-IN')}</span>
                        {originalPrice > trainingPrice && (
                          <span className={styles.progCardOrigPrice}>₹{originalPrice.toLocaleString('en-IN')}</span>
                        )}
                      </div>
                      <span className={styles.progCardScholarship}>{discountPct}% off</span>
                    </div>

                    {/* Actions */}
                    <div className={styles.progCardBtnGroup} onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (prog.brochureUrl) {
                            window.open(prog.brochureUrl, '_blank', 'noopener,noreferrer');
                          } else {
                            scrollToCurriculum(prog);
                          }
                        }}
                        className={styles.progCardViewBtn}
                        title={prog.brochureUrl ? 'View brochure' : 'View curriculum'}
                      >
                        <BookOpen size={13} />
                        <span>Brochure</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEnrollClick(prog);
                        }}
                        className={styles.progCardEnrollBtn}
                      >
                        <Zap size={13} />
                        <span>Enroll now</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Error Banner */}
      {paymentError && (
        <div
          style={{
            maxWidth: '650px',
            margin: '20px auto',
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '12px',
            padding: '12px 18px',
            color: '#991b1b',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            textAlign: 'left',
          }}
        >
          <X size={18} color="#dc2626" style={{ flexShrink: 0 }} />
          <div>{paymentError}</div>
        </div>
      )}

      {/* =========================================================================
          CURRICULUM DEEP-DIVE FOR SELECTED PROGRAM
          ========================================================================= */}
      {currentProg && (
        <main id="curriculum-deepdive" className={styles.mainLayout}>
          {/* Selected Program Header */}
          <div className={styles.sectionHeader}>
            <span className={styles.sectionBadge}>Curriculum</span>
            <h2 className={styles.sectionTitle}>{currentProg.title}</h2>
            <p className={styles.sectionSubtitle}>
              {currentProg.subtitle ||
                'A structured path from theory to real-world engineering, with live training and two portfolio projects.'}
            </p>
          </div>

          {/* Pricing & CTA Card for Selected Program */}
          <div className={styles.pricingHeroCard} style={{ margin: '0 auto 48px' }}>
            <div className={styles.priceDisplay}>
              <div className={styles.priceLabel}>All-inclusive tuition</div>
              <div className={styles.priceValueWrap}>
                <span className={styles.priceCurrent}>
                  ₹{(currentProg.pricing?.trainingPrice !== undefined ? currentProg.pricing.trainingPrice : 2400).toLocaleString('en-IN')}
                </span>
                {currentProg.pricing?.originalPrice && (
                  <span className={styles.priceOriginal}>
                    ₹{currentProg.pricing.originalPrice.toLocaleString('en-IN')}
                  </span>
                )}
                <span className={styles.priceDiscountBadge}>
                  {currentProg.pricing?.discountPercentage || 70}% scholarship applied
                </span>
              </div>
              <div className={styles.priceInternshipTag}>
                <CheckCircle2 size={16} color="#d97706" />
                <span>The 2-month industrial internship is <strong>100% free</strong></span>
              </div>
            </div>

            <div className={styles.ctaActionWrap}>
              <button
                type="button"
                onClick={() => handleEnrollClick(currentProg)}
                className={styles.enrollBtn}
              >
                <Zap size={18} />
                <span>
                  Enroll now
                </span>
              </button>

              {currentProg.brochureUrl ? (
                <a
                  href={currentProg.brochureUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.viewInvoiceLink}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: '#ea580c' }}
                >
                  <BookOpen size={15} /> View brochure
                </a>
              ) : null}
            </div>
          </div>

          {/* Section Navigation Tabs */}
          <div className={styles.navTabsWrapper}>
            <button
              onClick={() => setActiveSectionTab('all')}
              className={`${styles.navTabBtn} ${activeSectionTab === 'all' ? styles.navTabBtnActive : ''}`}
            >
              All sections
            </button>
            <button
              onClick={() => setActiveSectionTab('1')}
              className={`${styles.navTabBtn} ${activeSectionTab === '1' ? styles.navTabBtnActive : ''}`}
            >
              <span className={styles.tabNumberBadge}>1</span>
              Training
            </button>
            <button
              onClick={() => setActiveSectionTab('2')}
              className={`${styles.navTabBtn} ${activeSectionTab === '2' ? styles.navTabBtnActive : ''}`}
            >
              <span className={styles.tabNumberBadge}>2</span>
              Minor project
            </button>
            <button
              onClick={() => setActiveSectionTab('3')}
              className={`${styles.navTabBtn} ${activeSectionTab === '3' ? styles.navTabBtnActive : ''}`}
            >
              <span className={styles.tabNumberBadge}>3</span>
              Major project
            </button>
          </div>

          {/* ================= SECTION 1: TRAINING ================= */}
          {(activeSectionTab === 'all' || activeSectionTab === '1') && (
            <section id="training" className={styles.trainingCard}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <span
                  style={{
                    background: '#ea580c',
                    color: '#ffffff',
                    fontSize: '11px',
                    fontWeight: 900,
                    padding: '4px 10px',
                    borderRadius: '6px',
                    textTransform: 'uppercase',
                  }}
                >
                  Section 1
                </span>
                <span style={{ fontSize: '13px', fontWeight: 800, color: '#ea580c' }}>
                  {currentProg.sections?.[0]?.title || 'Engineering training'}
                </span>
              </div>

              <h3 style={{ fontSize: '24px', fontWeight: 900, color: '#1c1917', margin: '0 0 8px' }}>
                {currentProg.domain || 'Software engineering architecture'}
              </h3>
              <p style={{ fontSize: '14px', color: '#78716c', margin: '0 0 20px', lineHeight: 1.6 }}>
                {currentProg.sections?.[0]?.tagline ||
                  'Modern standards, component lifecycles, reactivity, state machines, strict typing and production deployment, taught in live weekend classes.'}
              </p>

              {/* Modules Grid */}
              <div className={styles.modulesGrid}>
                {currentProg.sections?.[0]?.modules && currentProg.sections[0].modules.length > 0 ? (
                  currentProg.sections[0].modules.map((mod: any, idx: number) => (
                    <div key={idx} className={styles.moduleBox}>
                      <div className={styles.moduleHeader}>
                        <div className={styles.moduleNumber}>Mod {mod.moduleNumber || idx + 1}</div>
                        <h4 className={styles.moduleTitle}>{mod.title}</h4>
                      </div>
                      {mod.topics && Array.isArray(mod.topics) && (
                        <ul className={styles.moduleTopicsList}>
                          {mod.topics.map((t: string, i: number) => (
                            <li key={i}>{t}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))
                ) : (
                  <>
                    <div className={styles.moduleBox}>
                      <div className={styles.moduleHeader}>
                        <div className={styles.moduleNumber}>Mod 1.1</div>
                        <h4 className={styles.moduleTitle}>Foundations &amp; architecture</h4>
                      </div>
                      <ul className={styles.moduleTopicsList}>
                        <li>Semantic design, the box model, and fluid layouts</li>
                        <li>Responsive layouts, CSS variables, and layout engines</li>
                        <li>Accessibility (a11y), clean DOM structure, and Core Web Vitals</li>
                      </ul>
                    </div>

                    <div className={styles.moduleBox}>
                      <div className={styles.moduleHeader}>
                        <div className={styles.moduleNumber}>Mod 1.2</div>
                        <h4 className={styles.moduleTitle}>Modern JavaScript (ES6+) &amp; async</h4>
                      </div>
                      <ul className={styles.moduleTopicsList}>
                        <li>The event loop, call stack, microtask queue, and promises</li>
                        <li>Async/await error handling, closures, scope, and functional patterns</li>
                        <li>Modular JS, ES modules, npm, and bundling</li>
                      </ul>
                    </div>

                    <div className={styles.moduleBox}>
                      <div className={styles.moduleHeader}>
                        <div className={styles.moduleNumber}>Mod 1.3</div>
                        <h4 className={styles.moduleTitle}>TypeScript for production systems</h4>
                      </div>
                      <ul className={styles.moduleTopicsList}>
                        <li>Static vs dynamic typing, strict mode, type guards &amp; narrowing</li>
                        <li>Interfaces, type aliases, generics, union types, and utility types</li>
                        <li>Typing API responses, events, and component props</li>
                      </ul>
                    </div>

                    <div className={styles.moduleBox}>
                      <div className={styles.moduleHeader}>
                        <div className={styles.moduleNumber}>Mod 1.4</div>
                        <h4 className={styles.moduleTitle}>Modern frameworks &amp; state</h4>
                      </div>
                      <ul className={styles.moduleTopicsList}>
                        <li>Component lifecycles, reactive state trees, and hook dependencies</li>
                        <li>Custom hooks for reusable logic and UI reactivity</li>
                        <li>Global state, context, and memoization</li>
                      </ul>
                    </div>

                    <div className={styles.moduleBox}>
                      <div className={styles.moduleHeader}>
                        <div className={styles.moduleNumber}>Mod 1.5</div>
                        <h4 className={styles.moduleTitle}>Full-stack &amp; API integration</h4>
                      </div>
                      <ul className={styles.moduleTopicsList}>
                        <li>Server vs client components, streaming, and SSR</li>
                        <li>API routes, secure authentication, and databases</li>
                        <li>Data fetching, caching, incremental regeneration, and SEO</li>
                      </ul>
                    </div>

                    <div className={styles.moduleBox}>
                      <div className={styles.moduleHeader}>
                        <div className={styles.moduleNumber}>Mod 1.6</div>
                        <h4 className={styles.moduleTitle}>Tooling, Git &amp; cloud deployment</h4>
                      </div>
                      <ul className={styles.moduleTopicsList}>
                        <li>Git workflows: branches, pull requests, and CI/CD</li>
                        <li>Automated code quality with ESLint, Prettier, and the TypeScript compiler</li>
                        <li>Cloud deployment, custom domains, and telemetry</li>
                      </ul>
                    </div>
                  </>
                )}
              </div>
            </section>
          )}

          {/* ================= SECTION 2: MINOR PROJECT ================= */}
          {(activeSectionTab === 'all' || activeSectionTab === '2') && (
            <section id="minor-project" className={styles.projectCard}>
              <div className={styles.projectHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span
                    style={{
                      background: '#059669',
                      color: '#ffffff',
                      fontSize: '11px',
                      fontWeight: 900,
                      padding: '4px 10px',
                      borderRadius: '6px',
                      textTransform: 'uppercase',
                    }}
                  >
                    Section 2
                  </span>
                  <span className={`${styles.projectBadge} ${styles.minorBadge}`}>
                    Minor project
                  </span>
                </div>
                <span style={{ fontSize: '13px', color: '#78716c', fontWeight: 600 }}>
                  About 3 weeks &bull; Mentor code reviews
                </span>
              </div>

              <h3 className={styles.projectTitle}>
                {currentProg.sections?.[1]?.title || 'SaaS Pulse • Analytics & productivity dashboard'}
              </h3>
              <div className={styles.projectTagline}>
                Modular architecture, real-time charts and a theme switcher
              </div>
              <p className={styles.projectDescription}>
                {currentProg.sections?.[1]?.description ||
                  'Build a responsive, production-ready SaaS admin dashboard from scratch, with modular components, fluid layouts, dark and light modes, and interactive charts.'}
              </p>

              <div className={styles.projectSpecsGrid}>
                <div className={styles.specsBox}>
                  <div className={styles.specsHeading}>
                    <Laptop size={16} color="#059669" /> Tech stack
                  </div>
                  <div className={styles.techPillsGroup}>
                    <span className={styles.techPill}>React 18</span>
                    <span className={styles.techPill}>Next.js 14</span>
                    <span className={styles.techPill}>TypeScript</span>
                    <span className={styles.techPill}>CSS Modules</span>
                    <span className={styles.techPill}>Recharts</span>
                    <span className={styles.techPill}>Lucide Icons</span>
                  </div>
                </div>

                <div className={styles.specsBox}>
                  <div className={styles.specsHeading}>
                    <CheckCircle2 size={16} color="#059669" /> What you&apos;ll build
                  </div>
                  <ul className={styles.deliverablesList}>
                    <li>Analytics charts for revenue, user activity, and conversion funnels</li>
                    <li>Dark and light theme toggle, saved in local storage</li>
                    <li>Searchable, filterable tables with sorting and pagination</li>
                    <li>Collapsible sidebar with active-route detection and a mobile drawer</li>
                    <li>Live Vercel deployment with a GitHub README and component docs</li>
                  </ul>
                </div>
              </div>
            </section>
          )}

          {/* ================= SECTION 3: MAJOR PROJECT ================= */}
          {(activeSectionTab === 'all' || activeSectionTab === '3') && (
            <section id="major-project" className={styles.projectCard}>
              <div className={styles.projectHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span
                    style={{
                      background: '#c2410c',
                      color: '#ffffff',
                      fontSize: '11px',
                      fontWeight: 900,
                      padding: '4px 10px',
                      borderRadius: '6px',
                      textTransform: 'uppercase',
                    }}
                  >
                    Section 3
                  </span>
                  <span className={`${styles.projectBadge} ${styles.majorBadge}`}>
                    Major project
                  </span>
                </div>
                <span style={{ fontSize: '13px', color: '#78716c', fontWeight: 600 }}>
                  About 5 weeks &bull; Capstone portfolio project
                </span>
              </div>

              <h3 className={styles.projectTitle}>
                {currentProg.sections?.[2]?.title || 'Binary Studio • E-learning & collaboration platform'}
              </h3>
              <div className={styles.projectTagline}>
                A full commercial app with streaming, auth and Razorpay payments
              </div>
              <p className={styles.projectDescription}>
                {currentProg.sections?.[2]?.description ||
                  'Build a commercial learning platform like Udemy or Coursera from the ground up: secure authentication, catalog search and dynamic routing, a custom video player that remembers progress, Razorpay payments, and verifiable digital certificates.'}
              </p>

              <div className={styles.projectSpecsGrid}>
                <div className={styles.specsBox}>
                  <div className={styles.specsHeading}>
                    <Boxes size={16} color="#ea580c" /> Tech stack
                  </div>
                  <div className={styles.techPillsGroup}>
                    <span className={styles.techPill}>Next.js 14 App Router</span>
                    <span className={styles.techPill}>TypeScript</span>
                    <span className={styles.techPill}>Custom design system</span>
                    <span className={styles.techPill}>REST API Integration</span>
                    <span className={styles.techPill}>Razorpay SDK</span>
                    <span className={styles.techPill}>Canvas Confetti</span>
                    <span className={styles.techPill}>Vercel CI/CD</span>
                  </div>
                </div>

                <div className={styles.specsBox}>
                  <div className={styles.specsHeading}>
                    <CheckCircle2 size={16} color="#ea580c" /> What you&apos;ll build
                  </div>
                  <ul className={styles.deliverablesList}>
                    <li>Full auth flow with JWT, OTP recovery and guest checkout</li>
                    <li>Course and internship catalog with live filtering and search</li>
                    <li>Responsive video player with chapters and progress sync</li>
                    <li>Razorpay payments with UPI QR, cards and NetBanking</li>
                    <li>Certificate engine with verifiable credential IDs and printable receipts</li>
                    <li>Personal LMS dashboard with progress tracking and course playback</li>
                  </ul>
                </div>
              </div>
            </section>
          )}

          {/* ================= 4 CREDENTIALS SHOWCASE ================= */}
          <div style={{ marginTop: '64px' }}>
            <div className={styles.sectionHeader}>
              <span className={styles.sectionBadge}>Credentials</span>
              <h2 className={styles.sectionTitle}>Earn 4 certifications in 2 months</h2>
              <p className={styles.sectionSubtitle}>
                Finish the 2-month internship and submit your Minor and Major projects to earn 4 corporate and academic credentials for your resume, LinkedIn and job applications.
              </p>
            </div>

            <div className={styles.credentialsGrid}>
              {/* 1. LOR */}
              <div className={styles.certCard}>
                <div className={styles.certTop}>
                  <div className={styles.certIconWrap} style={{ background: '#fafaf9', color: '#ea580c' }}>
                    <FileText size={26} />
                  </div>
                  <span className={styles.certBadge} style={{ background: '#fafaf9', color: '#c2410c' }}>
                    Recommendation
                  </span>
                  <h3 className={styles.certTitle}>Letter of Recommendation (LOR)</h3>
                  <p className={styles.certDescription}>
                    A personal, verifiable letter covering your project work, technical skills and problem-solving.
                  </p>
                </div>
                <div className={styles.certFooter}>
                  <ShieldCheck size={14} /> Signed by our lead architect &amp; mentor
                </div>
              </div>

              {/* 2. Internship Completion Certificate */}
              <div className={styles.certCard}>
                <div className={styles.certTop}>
                  <div className={styles.certIconWrap} style={{ background: '#f0fdf4', color: '#16a34a' }}>
                    <Briefcase size={26} />
                  </div>
                  <span className={styles.certBadge} style={{ background: '#f0fdf4', color: '#15803d' }}>
                    2-month industrial
                  </span>
                  <h3 className={styles.certTitle}>Internship Completion Certificate</h3>
                  <p className={styles.certDescription}>
                    Recognizes 2 months of hands-on industrial internship experience on production web systems.
                  </p>
                </div>
                <div className={styles.certFooter}>
                  <CheckCircle2 size={14} /> Verifiable credential ID &amp; QR code
                </div>
              </div>

              {/* 3. Training Certificate */}
              <div className={styles.certCard}>
                <div className={styles.certTop}>
                  <div className={styles.certIconWrap} style={{ background: '#faf5ff', color: '#9333ea' }}>
                    <Award size={26} />
                  </div>
                  <span className={styles.certBadge} style={{ background: '#faf5ff', color: '#7e22ce' }}>
                    Curriculum mastery
                  </span>
                  <h3 className={styles.certTitle}>Training Certificate</h3>
                  <p className={styles.certDescription}>
                    Certifies your mastery of software engineering, modern frameworks and architecture, verified through code assignments.
                  </p>
                </div>
                <div className={styles.certFooter}>
                  <ShieldCheck size={14} /> Academic Council accredited
                </div>
              </div>

              {/* 4. Outstanding & Excellence Certificate */}
              <div className={styles.certCard}>
                <div className={styles.certTop}>
                  <div className={styles.certIconWrap} style={{ background: '#fafaf9', color: '#d97706' }}>
                    <Sparkles size={26} />
                  </div>
                  <span className={styles.certBadge} style={{ background: '#fafaf9', color: '#b45309' }}>
                    Honors
                  </span>
                  <h3 className={styles.certTitle}>Outstanding &amp; Excellence Certificate</h3>
                  <p className={styles.certDescription}>
                    Awarded to standout students for exemplary code quality, design fidelity and community mentorship.
                  </p>
                </div>
                <div className={styles.certFooter}>
                  <Star size={14} /> Honors-tier portfolio recognition
                </div>
              </div>
            </div>
          </div>

          {/* ================= WEEKEND CLASS SCHEDULE DETAILS ================= */}
          <div className={styles.scheduleCard}>
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'rgba(251, 191, 36, 0.15)',
                  color: '#fbbf24',
                  padding: '4px 12px',
                  borderRadius: '100px',
                  fontSize: '12px',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  marginBottom: '12px',
                }}
              >
                <Calendar size={13} /> {currentProg.schedule?.badge || 'Flexible weekend schedule'}
              </div>
              <h3 className={styles.scheduleHeading}>Classes only on weekends</h3>
              <p className={styles.scheduleSub}>
                No clashes with college, exams or work. Every live class, coding lab and mentor doubt session happens on Saturday and Sunday.
              </p>

              <div className={styles.schedulePoints}>
                <div className={styles.scheduleItem}>
                  <Check size={18} color="#fbbf24" />
                  <span>{currentProg.schedule?.days || 'Live, interactive Saturday & Sunday masterclasses'}</span>
                </div>
                <div className={styles.scheduleItem}>
                  <Check size={18} color="#fbbf24" />
                  <span>HD session recordings, available 24/7, forever</span>
                </div>
                <div className={styles.scheduleItem}>
                  <Check size={18} color="#fbbf24" />
                  <span>1-on-1 weekend code reviews &amp; debugging help</span>
                </div>
                <div className={styles.scheduleItem}>
                  <Check size={18} color="#fbbf24" />
                  <span>Discord/WhatsApp developer community for questions 24/7</span>
                </div>
              </div>
            </div>

            <div className={styles.scheduleBoxRight}>
              <div className={styles.scheduleBoxDays}>Saturday &amp; Sunday</div>
              <div className={styles.scheduleBoxTimings}>
                {currentProg.schedule?.timings || 'Live sessions + 24/7 recordings'}
              </div>

              <button
                onClick={() => handleEnrollClick(currentProg)}
                className={styles.enrollBtn}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                Enroll now • ₹{(currentProg.pricing?.trainingPrice !== undefined ? currentProg.pricing.trainingPrice : 2400).toLocaleString('en-IN')}
              </button>
            </div>
          </div>
        </main>
      )}

      {/* Modern Light Mode Footer */}
      <Footer />

      {/* ================= PAYMENT RECEIPT MODAL ON SUCCESS ================= */}
      {paymentStep === 'success' && paymentReceipt && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'rgba(28, 25, 23, 0.75)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '540px',
              background: '#ffffff',
              borderRadius: '24px',
              border: '1px solid #e7e5e4',
              boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.35)',
              overflow: 'hidden',
              textAlign: 'center',
              padding: '32px 28px',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: '#ecfdf5',
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
              }}
            >
              <CheckCircle2 size={38} />
            </div>

            <h2 style={{ fontSize: '22px', fontWeight: 900, color: '#1c1917', margin: '0 0 6px' }}>
              You&apos;re enrolled
            </h2>
            <p style={{ fontSize: '13px', color: '#78716c', margin: '0 0 20px', lineHeight: 1.5 }}>
              Welcome to <strong>{paymentReceipt.courseTitle}</strong> (Weekend Cohort 2026).
            </p>

            <div
              style={{
                background: '#fafaf9',
                border: '1px solid #e7e5e4',
                borderRadius: '14px',
                padding: '16px 20px',
                textAlign: 'left',
                fontSize: '13px',
                marginBottom: '22px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: '#78716c' }}>Student</span>
                <strong>{paymentReceipt.userEmail}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: '#78716c' }}>Amount paid</span>
                <span style={{ color: '#059669', fontWeight: 800 }}>₹{paymentReceipt.amount.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: '#78716c' }}>Internship fee</span>
                <span style={{ color: '#ea580c', fontWeight: 800 }}>₹0 (100% free)</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: '#78716c' }}>Razorpay payment ID</span>
                <span style={{ fontFamily: 'monospace', fontSize: '12px' }}>{paymentReceipt.paymentId}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#78716c' }}>Schedule</span>
                <strong style={{ color: '#d97706' }}>Live weekend classes (Sat &amp; Sun)</strong>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                type="button"
                onClick={() => router.push('/lms')}
                className={styles.enrollBtn}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                Go to My Learning
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  padding: '10px',
                  background: 'none',
                  border: '1px solid #d6d3d1',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#57534e',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <Printer size={15} /> Print receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Guest Authentication Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={handleAuthSuccess}
        title="Sign in to enroll"
        subtitle={`Sign in or create an account to complete your ${pendingProgramForEnroll?.title || currentProg?.title || 'Training & Internship'} enrollment.`}
      />
    </div>
  );
}

export default function TrainingPageClient({ initialPrograms }: { initialPrograms: any[] }) {
  return (
    <React.Suspense
      fallback={
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fafaf9' }}>
          <div style={{ textAlign: 'center', color: '#78716c' }}>
            <p style={{ fontWeight: 700, fontSize: '16px' }}>Loading programs…</p>
          </div>
        </div>
      }
    >
      <TrainingAndInternshipContent initialPrograms={initialPrograms} />
    </React.Suspense>
  );
}
