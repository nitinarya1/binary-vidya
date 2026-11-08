'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useRouter, useSearchParams } from 'next/navigation';
import confetti from 'canvas-confetti';
import { AuthModal } from '../../components/AuthModal';
import Footer from '../../components/Footer';
import BinaryLoadingCircle from '../../components/BinaryLoadingCircle';
import styles from './training.module.css';
import { ArrowRight, ExternalLink, Search } from 'lucide-react';

// Shown when a program has no syllabus saved yet.
const FALLBACK_MODULES = [
  {
    moduleNumber: '1.1',
    title: 'Foundations and architecture',
    topics: [
      'Semantic design, the box model, and fluid layouts',
      'Responsive layouts, CSS variables, and layout engines',
      'Accessibility (a11y), clean DOM structure, and Core Web Vitals',
    ],
  },
  {
    moduleNumber: '1.2',
    title: 'Modern JavaScript (ES6+) and async',
    topics: [
      'The event loop, call stack, microtask queue, and promises',
      'Async/await error handling, closures, scope, and functional patterns',
      'Modular JS, ES modules, npm, and bundling',
    ],
  },
  {
    moduleNumber: '1.3',
    title: 'TypeScript for production systems',
    topics: [
      'Static vs dynamic typing, strict mode, type guards and narrowing',
      'Interfaces, type aliases, generics, union types, and utility types',
      'Typing API responses, events, and component props',
    ],
  },
  {
    moduleNumber: '1.4',
    title: 'Modern frameworks and state',
    topics: [
      'Component lifecycles, reactive state trees, and hook dependencies',
      'Custom hooks for reusable logic and UI reactivity',
      'Global state, context, and memoization',
    ],
  },
  {
    moduleNumber: '1.5',
    title: 'Full-stack and API integration',
    topics: [
      'Server vs client components, streaming, and SSR',
      'API routes, secure authentication, and databases',
      'Data fetching, caching, incremental regeneration, and SEO',
    ],
  },
  {
    moduleNumber: '1.6',
    title: 'Tooling, Git and cloud deployment',
    topics: [
      'Git workflows: branches, pull requests, and CI/CD',
      'Automated code quality with ESLint, Prettier, and the TypeScript compiler',
      'Cloud deployment, custom domains, and telemetry',
    ],
  },
];

// Shown when a program has no credentials saved yet.
const FALLBACK_CREDENTIALS = [
  {
    title: 'Letter of Recommendation (LOR)',
    description: 'A personal letter covering your project work, technical skills and problem-solving.',
    highlight: 'Signed by our lead architect and mentor',
  },
  {
    title: 'Internship Completion Certificate',
    description: 'Records two months of hands-on internship work on production web systems.',
    highlight: 'Credential ID and QR code you can verify online',
  },
  {
    title: 'Training Certificate',
    description: 'Covers the training modules, checked through graded code assignments.',
    highlight: 'Academic Council accredited',
  },
  {
    title: 'Outstanding & Excellence Certificate',
    description: 'Given to students whose Minor and Major projects stand out for code quality and design.',
    highlight: 'Awarded on merit',
  },
];

const FILTERS: { id: 'all' | 'internship' | 'training' | 'bootcamp'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'internship', label: 'Internships' },
  { id: 'training', label: 'Trainings' },
  { id: 'bootcamp', label: 'Bootcamps' },
];

const inr = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const priceOf = (p: any) => (p?.pricing?.trainingPrice !== undefined ? p.pricing.trainingPrice : 2400);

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
          image: 'https://binaryvidya.com/images/binary-vidya-icon.png',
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

  const currentProg = selectedProgram;

  // Details for the selected program
  const trainingSection = currentProg?.sections?.[0];
  const modules: any[] =
    Array.isArray(trainingSection?.modules) && trainingSection.modules.length > 0
      ? trainingSection.modules
      : FALLBACK_MODULES;
  const projects: any[] = (currentProg?.sections || [])
    .slice(1)
    .filter((s: any) => s && (s.projectOverview || s.description || s.projectTitle));
  const credentials: any[] =
    Array.isArray(currentProg?.credentials) && currentProg.credentials.length > 0
      ? currentProg.credentials
      : FALLBACK_CREDENTIALS;
  const highlights: string[] = Array.isArray(currentProg?.highlights) ? currentProg.highlights : [];
  const currentPrice = priceOf(currentProg);
  const currentOriginal = currentProg?.pricing?.originalPrice;
  const internshipPrice = currentProg?.pricing?.internshipPrice;

  return (
    <div className={styles.page}>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      {/* Intro */}
      <header className={styles.hero}>
        <div className={styles.wrap}>
          <p className={styles.overline}>Live online · Saturdays &amp; Sundays</p>
          <h1 className={styles.heroTitle}>Industrial training and a 2‑month internship</h1>
          <p className={styles.heroLead}>
            Live weekend classes with a mentor, a Minor and a Major portfolio project, then a 2-month industrial
            internship. You finish with 4 credentials, each with an ID that can be checked on this site.
          </p>

          <dl className={styles.heroFacts}>
            <div>
              <dt>Classes</dt>
              <dd>Live, Saturday and Sunday</dd>
            </div>
            <div>
              <dt>Internship</dt>
              <dd>2 months, no extra fee</dd>
            </div>
            <div>
              <dt>Credentials</dt>
              <dd>4, including an LOR</dd>
            </div>
          </dl>
        </div>
      </header>

      {/* Program list */}
      <section className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="programs-title">
        <div className={styles.wrap}>
          <div className={styles.rowHead}>
            <div>
              <h2 id="programs-title" className={styles.sectionTitle}>
                Programs
              </h2>
              <p className={styles.sectionLead}>
                Every program has live weekend classes, two projects and an industrial certificate. Pick one to see
                its syllabus and fees.
              </p>
            </div>
          </div>

          <div className={styles.controls}>
            <div className={styles.filters} role="group" aria-label="Program type">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActiveFilter(f.id)}
                  aria-pressed={activeFilter === f.id}
                  className={`${styles.filter} ${activeFilter === f.id ? styles.filterActive : ''}`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <label className={styles.search}>
              <span className={styles.srOnly}>Search programs</span>
              <Search size={16} className={styles.searchIcon} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search by track, domain or title"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={styles.searchInput}
              />
            </label>
          </div>

          {loading ? (
            <div className={styles.loading}>
              <BinaryLoadingCircle fullscreen={false} size={42} text="Loading programs…" />
            </div>
          ) : filteredPrograms.length === 0 ? (
            <p className={styles.empty}>
              {programs.length === 0
                ? 'No programs are open for enrolment right now.'
                : 'No programs match. Try a different search or filter.'}
            </p>
          ) : (
            <div className={styles.cardGrid}>
              {filteredPrograms.map((prog) => {
                const isSelected =
                  selectedProgram && (selectedProgram.id === prog.id || selectedProgram.slug === prog.slug);
                const trainingPrice = priceOf(prog);
                const originalPrice = prog.pricing?.originalPrice !== undefined ? prog.pricing.originalPrice : 7999;
                const discountPct =
                  prog.pricing?.discountPercentage || Math.round((1 - trainingPrice / originalPrice) * 100) || 70;

                return (
                  <article
                    key={prog.id || prog.slug}
                    className={`${styles.card} ${isSelected ? styles.cardSelected : ''}`}
                  >
                    <div className={styles.cardMedia}>
                      {prog.thumbnail ? (
                        <img src={prog.thumbnail} loading="lazy" decoding="async" alt="" />
                      ) : (
                        <span className={styles.mediaFallback}>{(prog.track || prog.title || 'B')[0]}</span>
                      )}
                    </div>

                    <div className={styles.cardBody}>
                      <p className={styles.cardMeta}>{prog.track || prog.domain || 'Engineering track'}</p>
                      <h3 className={styles.cardTitle}>
                        <Link
                          href={`/training-and-internship?program=${prog.slug || prog.id}#curriculum-deepdive`}
                          onClick={() => setSelectedProgram(prog)}
                          className={styles.cardLink}
                        >
                          {prog.title}
                        </Link>
                      </h3>
                      <p className={`${styles.cardText} ${styles.clamp2}`}>
                        {prog.subtitle || 'Hands-on training, Minor and Major projects, and verified credentials.'}
                      </p>
                      <p className={styles.cardDetail}>
                        {prog.schedule?.badge || 'Live weekend batches'} ·{' '}
                        {prog.rawDuration || prog.duration?.total || '2-month internship + training'}
                      </p>

                      <div className={styles.cardFoot}>
                        <span className={styles.price}>
                          {inr(trainingPrice)}
                          {originalPrice > trainingPrice && (
                            <>
                              {' '}
                              <s className={styles.priceWas}>{inr(originalPrice)}</s>
                              <span className={styles.priceOff}>{discountPct}% off</span>
                            </>
                          )}
                        </span>
                        {isSelected ? (
                          <span className={styles.cardState}>Shown below</span>
                        ) : (
                          <span className={styles.cardCta} aria-hidden="true">
                            Details <ArrowRight size={14} />
                          </span>
                        )}
                      </div>

                      {prog.brochureUrl && (
                        <a
                          href={prog.brochureUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.cardBrochure}
                        >
                          Brochure (PDF) <ExternalLink size={13} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {paymentError && (
        <div className={styles.wrap}>
          <p className={styles.errorBox} role="alert">
            {paymentError}
          </p>
        </div>
      )}

      {/* Selected program */}
      {currentProg && (
        <main id="curriculum-deepdive" className={styles.details}>
          <div className={styles.wrap}>
            <div className={styles.detailsHead}>
              <p className={styles.overline}>{currentProg.track || currentProg.domain || 'Program'}</p>
              <h2 className={styles.detailsTitle}>{currentProg.title}</h2>
              {currentProg.subtitle && <p className={styles.sectionLead}>{currentProg.subtitle}</p>}
            </div>

            <div className={styles.detailsGrid}>
              {/* Fees and enrolment */}
              <aside className={styles.panel} aria-label="Fees and enrolment">
                <p className={styles.panelPrice}>
                  {inr(currentPrice)}
                  {currentOriginal && currentOriginal > currentPrice && (
                    <s className={styles.priceWas}>{inr(currentOriginal)}</s>
                  )}
                </p>
                <p className={styles.panelNote}>
                  {currentProg.pricing?.discountPercentage || 70}% scholarship applied. The internship is free.
                </p>

                <dl className={styles.facts}>
                  <div>
                    <dt>Internship fee</dt>
                    <dd>{internshipPrice ? inr(internshipPrice) : 'Free, included with the training'}</dd>
                  </div>
                  <div>
                    <dt>Classes</dt>
                    <dd>{currentProg.schedule?.days || 'Saturday & Sunday'}</dd>
                  </div>
                  <div>
                    <dt>Format</dt>
                    <dd>{currentProg.schedule?.timings || 'Live sessions + recordings'}</dd>
                  </div>
                  <div>
                    <dt>Duration</dt>
                    <dd>{currentProg.rawDuration || currentProg.duration?.total || '2-month internship + training'}</dd>
                  </div>
                  {currentProg.eligibility && (
                    <div>
                      <dt>Open to</dt>
                      <dd>{currentProg.eligibility}</dd>
                    </div>
                  )}
                </dl>

                <button type="button" onClick={() => handleEnrollClick(currentProg)} className={styles.btnPrimary}>
                  Enroll for {inr(currentPrice)}
                </button>

                {currentProg.brochureUrl && (
                  <a
                    href={currentProg.brochureUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.textLink}
                  >
                    Download the brochure <ExternalLink size={14} aria-hidden="true" />
                  </a>
                )}
              </aside>

              <div className={styles.detailsBody}>
                {/* Syllabus */}
                <section className={styles.block} aria-labelledby="syllabus-title">
                  <h3 id="syllabus-title" className={styles.blockTitle}>
                    Syllabus
                  </h3>
                  <p className={styles.blockLead}>
                    {trainingSection?.tagline ||
                      'Modern standards, component lifecycles, state, strict typing and production deployment, taught in live weekend classes.'}
                  </p>
                  {trainingSection?.description && <p className={styles.blockText}>{trainingSection.description}</p>}

                  <ol className={styles.modules}>
                    {modules.map((mod: any, idx: number) => (
                      <li key={idx} className={styles.module}>
                        <span className={styles.moduleNum}>{mod.moduleNumber || idx + 1}</span>
                        <div>
                          <h4 className={styles.moduleTitle}>{mod.title}</h4>
                          {Array.isArray(mod.topics) && mod.topics.length > 0 && (
                            <ul className={styles.topics}>
                              {mod.topics.map((t: string, i: number) => (
                                <li key={i}>{t}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>

                {/* Projects */}
                {projects.length > 0 && (
                  <section className={styles.block} aria-labelledby="projects-title">
                    <h3 id="projects-title" className={styles.blockTitle}>
                      Projects
                    </h3>
                    <p className={styles.blockLead}>
                      Built during the internship, with a mentor reviewing your code.
                    </p>

                    {projects.map((s: any, idx: number) => {
                      const ov = s.projectOverview || {};
                      return (
                        <div key={s.id || idx} className={styles.project}>
                          <p className={styles.projectMeta}>{ov.type || s.title}</p>
                          <h4 className={styles.projectTitle}>{ov.name || s.projectTitle || s.tagline || s.title}</h4>
                          {s.description && <p className={styles.blockText}>{s.description}</p>}
                          {Array.isArray(ov.deliverables) && ov.deliverables.length > 0 && (
                            <ul className={styles.topics}>
                              {ov.deliverables.map((d: string, i: number) => (
                                <li key={i}>{d}</li>
                              ))}
                            </ul>
                          )}
                          {Array.isArray(ov.stack) && ov.stack.length > 0 && (
                            <p className={styles.projectStack}>
                              <span>Stack:</span> {ov.stack.join(', ')}
                            </p>
                          )}
                          {ov.mentorship && <p className={styles.projectStack}>{ov.mentorship}</p>}
                        </div>
                      );
                    })}
                  </section>
                )}

                {/* Credentials */}
                <section className={styles.block} aria-labelledby="credentials-title">
                  <h3 id="credentials-title" className={styles.blockTitle}>
                    {credentials.length} credentials when you finish
                  </h3>
                  <p className={styles.blockLead}>
                    Complete the 2-month internship and submit your Minor and Major projects. Each document has an ID
                    that anyone can check on the{' '}
                    <Link href="/verify-certificate" className={styles.inlineLink}>
                      verification page
                    </Link>
                    .
                  </p>

                  <ul className={styles.creds}>
                    {credentials.map((c: any, idx: number) => (
                      <li key={c.id || idx} className={styles.cred}>
                        <h4 className={styles.credTitle}>{c.title}</h4>
                        {c.description && <p className={styles.blockText}>{c.description}</p>}
                        {c.highlight && <p className={styles.credNote}>{c.highlight}</p>}
                      </li>
                    ))}
                  </ul>
                </section>

                {/* Schedule */}
                <section className={styles.block} aria-labelledby="schedule-title">
                  <h3 id="schedule-title" className={styles.blockTitle}>
                    Classes only on weekends
                  </h3>
                  <p className={styles.blockLead}>
                    Live classes, coding labs and doubt sessions all happen on Saturday and Sunday, so they don&apos;t
                    clash with college, exams or work.
                  </p>
                  <ul className={styles.plainList}>
                    <li>{currentProg.schedule?.days || 'Live Saturday and Sunday classes'}</li>
                    <li>Recordings of every session, available at any time</li>
                    <li>One-to-one code reviews and debugging help on weekends</li>
                    <li>A Discord/WhatsApp group for questions between classes</li>
                  </ul>
                </section>

                {highlights.length > 0 && (
                  <section className={styles.block} aria-labelledby="included-title">
                    <h3 id="included-title" className={styles.blockTitle}>
                      Also included
                    </h3>
                    <ul className={styles.plainList}>
                      {highlights.map((h: string, i: number) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </section>
                )}

                {/* Repeats the enrol action at the end of the page on narrow screens only */}
                <div className={styles.closing}>
                  <p className={styles.closingText}>
                    {currentProg.title}: {inr(currentPrice)}, internship included.
                  </p>
                  <button type="button" onClick={() => handleEnrollClick(currentProg)} className={styles.btnPrimary}>
                    Enroll now
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      )}

      <Footer />

      {/* Receipt after a successful payment */}
      {paymentStep === 'success' && paymentReceipt && (
        <div className={styles.overlay}>
          <div className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="receipt-title">
            <h2 id="receipt-title" className={styles.dialogTitle}>
              You&apos;re enrolled
            </h2>
            <p className={styles.dialogText}>
              Welcome to <strong>{paymentReceipt.courseTitle}</strong> (Weekend Cohort 2026).
            </p>

            <dl className={styles.receipt}>
              <div>
                <dt>Student</dt>
                <dd>{paymentReceipt.userEmail}</dd>
              </div>
              <div>
                <dt>Amount paid</dt>
                <dd>{inr(paymentReceipt.amount)}</dd>
              </div>
              <div>
                <dt>Internship fee</dt>
                <dd>₹0 (free)</dd>
              </div>
              <div>
                <dt>Razorpay payment ID</dt>
                <dd className={styles.mono}>{paymentReceipt.paymentId}</dd>
              </div>
              <div>
                <dt>Schedule</dt>
                <dd>Live weekend classes (Sat &amp; Sun)</dd>
              </div>
            </dl>

            <div className={styles.dialogActions}>
              <button type="button" onClick={() => router.push('/my-learning')} className={styles.btnPrimary}>
                Go to My Learning
              </button>
              <button type="button" onClick={() => window.print()} className={styles.textButton}>
                Print receipt
              </button>
            </div>
          </div>
        </div>
      )}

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
        <div className={styles.suspense}>
          <p>Loading programs…</p>
        </div>
      }
    >
      <TrainingAndInternshipContent initialPrograms={initialPrograms} />
    </React.Suspense>
  );
}
