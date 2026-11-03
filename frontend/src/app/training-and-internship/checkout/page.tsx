'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useRouter, useSearchParams, useParams } from 'next/navigation';
import confetti from 'canvas-confetti';
import { useAuth } from '../../../context/AuthContext';
import { AuthModal } from '../../../components/AuthModal';
import BinaryLoadingCircle from '../../../components/BinaryLoadingCircle';
import styles from './checkout.module.css';
import {
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Lock,
  Zap,
  ArrowRight,
  Printer,
  BookOpen,
  Award,
  Layers,
  Code,
  Sparkles,
  QrCode,
  CreditCard,
  Building2,
  Smartphone,
  AlertCircle,
  User as UserIcon,
  Tag,
  Gift,
  HelpCircle,
  FileCheck,
  Check,
} from 'lucide-react';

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

function TrainingCheckoutContent({ initialSlug }: { initialSlug?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams();
  const { user } = useAuth();

  // Selected Program Slug resolution
  const resolvedSlug =
    initialSlug ||
    (params?.slug as string) ||
    searchParams?.get('program') ||
    searchParams?.get('slug') ||
    '';

  const [programData, setProgramData] = useState<any>(null);
  const [loadingProgram, setLoadingProgram] = useState(true);

  // Guest details state
  const [studentName, setStudentName] = useState(user?.name || searchParams?.get('name') || '');
  const [studentEmail, setStudentEmail] = useState(user?.email || searchParams?.get('email') || '');
  const [studentPhone, setStudentPhone] = useState(user?.phone || searchParams?.get('phone') || '');

  // Payment states
  const [selectedMethod, setSelectedMethod] = useState<'upi' | 'cards' | 'netbanking'>('upi');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [paymentStep, setPaymentStep] = useState<'idle' | 'initiating' | 'verifying' | 'success' | 'failed'>('idle');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentReceipt, setPaymentReceipt] = useState<PaymentReceiptData | null>(null);

  // Coupon state
  const initialCoupon = searchParams?.get('coupon') || '';
  const [couponInput, setCouponInput] = useState(initialCoupon);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    finalAmount: number;
    description?: string;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);

  // Sync user state or query params to inputs
  useEffect(() => {
    if (user) {
      if (!studentName && user.name) setStudentName(user.name);
      if (!studentEmail && user.email) setStudentEmail(user.email);
      if (!studentPhone && user.phone) setStudentPhone(user.phone);
    } else if (searchParams) {
      const qName = searchParams.get('name');
      const qEmail = searchParams.get('email');
      const qPhone = searchParams.get('phone');
      if (qName) setStudentName((prev) => prev || qName);
      if (qEmail) setStudentEmail((prev) => prev || qEmail);
      if (qPhone) setStudentPhone((prev) => prev || qPhone);
    }
  }, [user, searchParams]);

  // Load Program from database
  useEffect(() => {
    async function loadProgram() {
      try {
        setLoadingProgram(true);
        const queryUrl = resolvedSlug
          ? `/api/training-internship?slug=${encodeURIComponent(resolvedSlug)}`
          : `/api/training-internship`;

        const res = await fetch(queryUrl);
        const data = await res.json();

        if (data.success) {
          if (data.program) {
            setProgramData(data.program);
          } else if (Array.isArray(data.programs) && data.programs.length > 0) {
            // Find matched or default to first
            if (resolvedSlug) {
              const matched = data.programs.find(
                (p: any) =>
                  p.slug === resolvedSlug ||
                  p._id === resolvedSlug ||
                  p.id === resolvedSlug
              );
              setProgramData(matched || data.programs[0]);
            } else {
              setProgramData(data.programs[0]);
            }
          }
        }
      } catch (err) {
        console.error('Failed to load training program for checkout:', err);
      } finally {
        setLoadingProgram(false);
      }
    }
    loadProgram();
  }, [resolvedSlug]);

  useEffect(() => {
    ensureRazorpayLoaded();
  }, []);

  // Pricing calculations
  const basePrice =
    programData?.trainingPrice !== undefined
      ? Number(programData.trainingPrice)
      : programData?.pricing?.trainingPrice !== undefined
      ? Number(programData.pricing.trainingPrice)
      : programData?.price !== undefined
      ? Number(programData.price)
      : 2400;

  const originalPrice =
    programData?.originalPrice !== undefined
      ? Number(programData.originalPrice)
      : programData?.pricing?.originalPrice !== undefined
      ? Number(programData.pricing.originalPrice)
      : Math.round(basePrice * 2.5);

  const discountPercentage =
    originalPrice > basePrice
      ? Math.round(((originalPrice - basePrice) / originalPrice) * 100)
      : 70;

  const payableAmount = appliedCoupon
    ? Math.max(0, basePrice - appliedCoupon.discountAmount)
    : basePrice;
  const programTitle = programData?.title || 'Training & Internship Program';

  // Apply Coupon
  const handleApplyCoupon = async (codeToApply: string, explicitAmount?: number) => {
    if (!codeToApply || !codeToApply.trim()) return;
    const cleanCode = codeToApply.trim().toUpperCase();
    const amountToValidate = explicitAmount !== undefined ? explicitAmount : basePrice;

    try {
      setCouponLoading(true);
      setCouponError(null);
      setCouponSuccess(null);

      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: cleanCode,
          amount: amountToValidate,
          itemType: 'training',
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "That coupon code isn't valid.");
      }

      setAppliedCoupon({
        code: data.coupon.code,
        discountAmount: data.discountAmount,
        finalAmount: Math.max(0, amountToValidate - data.discountAmount),
        description: data.coupon.description,
      });
      setCouponInput(data.coupon.code);
      setCouponSuccess(`${data.coupon.code} applied. You save ₹${data.discountAmount.toLocaleString('en-IN')}.`);
    } catch (err: any) {
      setCouponError(err.message || "Couldn't apply this coupon. Try again.");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError(null);
    setCouponSuccess(null);
  };

  // When program data finishes loading, apply initial coupon with true resolved price
  useEffect(() => {
    if (!loadingProgram && programData && initialCoupon) {
      const realPrice =
        programData?.trainingPrice !== undefined
          ? Number(programData.trainingPrice)
          : programData?.pricing?.trainingPrice !== undefined
          ? Number(programData.pricing.trainingPrice)
          : programData?.price !== undefined
          ? Number(programData.price)
          : 2400;

      handleApplyCoupon(initialCoupon, realPrice);
    }
  }, [loadingProgram, programData, initialCoupon]);

  // Razorpay Payment Handler
  const triggerRazorpayPayment = useCallback(
    async (payerUser: any) => {
      try {
        setPaymentStep('initiating');
        setPaymentError(null);

        const loaded = await ensureRazorpayLoaded();
        if (!loaded || typeof (window as any).Razorpay === 'undefined') {
          throw new Error("Couldn't load payments. Check your connection and try again.");
        }

        const effectiveEmail = payerUser?.email || studentEmail;
        const effectiveName = payerUser?.name || studentName || 'Student';
        const effectivePhone = payerUser?.phone || studentPhone || '9999999999';

        if (!effectiveEmail || !effectiveEmail.includes('@')) {
          setPaymentStep('failed');
          setPaymentError('Enter a valid email address to continue.');
          return;
        }

        const targetCourseId = programData?.slug || programData?._id || resolvedSlug || 'training-internship';

        const res = await fetch('/api/payment/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${(typeof window !== 'undefined' && localStorage.getItem('bv_token')) || ''}` },
          body: JSON.stringify({
            courseId: targetCourseId,
            userEmail: effectiveEmail,
            userName: effectiveName,
            userPhone: effectivePhone,
            userId: payerUser?.id || '',
            couponCode: appliedCoupon ? appliedCoupon.code : undefined,
          }),
        });

        const orderData = await res.json();
        if (!orderData.success || (!orderData.orderId && !orderData.isFree)) {
          throw new Error(orderData.message || "We couldn't start your payment. Try again.");
        }

        // 100% free / instant completion
        if (orderData.isFree || orderData.finalAmount === 0 || orderData.amount === 0) {
          setPaymentReceipt({
            paymentId: orderData.paymentId || `free_${Date.now()}`,
            orderId: orderData.orderId,
            amount: 0,
            courseTitle: programTitle,
            userEmail: effectiveEmail,
            date: new Date().toLocaleString('en-IN', {
              dateStyle: 'medium',
              timeStyle: 'short',
            }),
          });
          setPaymentStep('success');

          try {
            confetti({
              particleCount: 140,
              spread: 80,
              origin: { y: 0.6 },
            });
          } catch (cErr) {}
          return;
        }

        const razorpayKey =
          orderData.keyId ||
          process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
          'rzp_live_Tfq3IKESmuLNdd';

        const options: any = {
          key: razorpayKey,
          amount: orderData.amount, // in paise
          currency: orderData.currency || 'INR',
          name: 'Binary Vidya',
          description: programTitle,
          image: '/images/binary-vidya-icon.png?v=4',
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
                  paymentMethod: selectedMethod,
                }),
              });

              const verifyData = await verifyRes.json();
              if (verifyData.success) {
                setPaymentReceipt({
                  paymentId: response.razorpay_payment_id,
                  orderId: response.razorpay_order_id,
                  amount: appliedCoupon ? appliedCoupon.finalAmount : basePrice,
                  courseTitle: programTitle,
                  userEmail: effectiveEmail,
                  date: new Date().toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }),
                });
                setPaymentStep('success');

                try {
                  confetti({
                    particleCount: 140,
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
            name: effectiveName,
            email: effectiveEmail,
            contact: effectivePhone,
          },
          notes: {
            program: programTitle,
            track: programData?.domain || programData?.track || 'Software Engineering',
            price: String(basePrice),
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
    [programData, resolvedSlug, studentEmail, studentName, studentPhone, appliedCoupon, basePrice, programTitle, selectedMethod]
  );

  const handleCheckoutClick = () => {
    // Payments require a signed-in account (the server identifies the buyer from the login token)
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    triggerRazorpayPayment(user);
  };

  const handleAuthSuccess = (authenticatedUser: any) => {
    setShowAuthModal(false);
    triggerRazorpayPayment(authenticatedUser);
  };

  if (loadingProgram) {
    return (
      <div className={styles.container} style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <BinaryLoadingCircle fullscreen={false} size={42} text="Loading checkout…" />
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      {/* Header */}
      <nav className={styles.navbar}>
        <div className={styles.navWrapper}>
          <Link href="/training-and-internship" className={styles.brandLink}>
            <img
              src="/images/binary-vidya-icon-192.png?v=4"
              alt="Binary Vidya"
              className={styles.brandNavIcon}
            />
            <img
              src="/images/binary-vidya-wordmark.png?v=4"
              alt="Binary Vidya"
              className={styles.brandNavWordmark}
            />
          </Link>
          <div className={styles.secureBadge}>
            <Lock size={14} />
            <span>Secure checkout</span>
          </div>
        </div>
      </nav>

      {/* Main Layout */}
      <main className={styles.mainLayout}>
        {paymentStep === 'success' && paymentReceipt ? (
          /* ================= SUCCESS CONFIRMATION RECEIPT ================= */
          <div className={styles.receiptContainer}>
            <div className={styles.receiptIconWrap}>
              <CheckCircle2 size={36} />
            </div>

            <h1 className={styles.receiptTitle}>You&apos;re enrolled</h1>
            <p className={styles.receiptSubtitle}>
              Your seat in <strong>{paymentReceipt.courseTitle}</strong> is confirmed.
            </p>

            <div className={styles.receiptTable}>
              <div className={styles.receiptRow}>
                <span className={styles.receiptLabel}>Email</span>
                <span className={styles.receiptValue}>{paymentReceipt.userEmail}</span>
              </div>
              <div className={styles.receiptRow}>
                <span className={styles.receiptLabel}>Amount paid</span>
                <span className={styles.receiptValue} style={{ color: '#059669', fontSize: 16 }}>
                  ₹{paymentReceipt.amount.toLocaleString('en-IN')} (incl. all taxes)
                </span>
              </div>
              <div className={styles.receiptRow}>
                <span className={styles.receiptLabel}>2-month industrial internship</span>
                <span className={styles.receiptValue} style={{ color: '#ea580c' }}>
                  Included, 100% free
                </span>
              </div>
              <div className={styles.receiptRow}>
                <span className={styles.receiptLabel}>Razorpay payment ID</span>
                <span className={styles.receiptValue} style={{ fontFamily: 'monospace', fontSize: 12 }}>
                  {paymentReceipt.paymentId}
                </span>
              </div>
              <div className={styles.receiptRow}>
                <span className={styles.receiptLabel}>Order ID</span>
                <span className={styles.receiptValue} style={{ fontFamily: 'monospace', fontSize: 12 }}>
                  {paymentReceipt.orderId}
                </span>
              </div>
              <div className={styles.receiptRow}>
                <span className={styles.receiptLabel}>Schedule</span>
                <span className={styles.receiptValue} style={{ color: '#d97706' }}>
                  Live weekend classes (Sat &amp; Sun)
                </span>
              </div>
              <div className={styles.receiptRow}>
                <span className={styles.receiptLabel}>Date</span>
                <span className={styles.receiptValue}>{paymentReceipt.date}</span>
              </div>
            </div>

            <div className={styles.receiptActions}>
              <button
                type="button"
                onClick={() => router.push('/lms')}
                className={styles.startCourseBtn}
              >
                Go to My Learning
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className={styles.printReceiptBtn}
              >
                <Printer size={15} /> Print receipt
              </button>
            </div>
          </div>
        ) : (
          /* ================= MAIN CHECKOUT GRID ================= */
          <div className={styles.checkoutGrid}>
            {/* Left Column: Program Overview & Highlights */}
            <div>
              <section className={styles.cardSection}>
                <div className={styles.cardHeader}>
                  <BookOpen size={20} color="#ea580c" />
                  <h2 className={styles.cardTitle}>Your program</h2>
                </div>

                {/* Live Thumbnail from Super Admin */}
                {programData?.thumbnail ? (
                  <div className={styles.thumbnailWrapper}>
                    <img
                      src={programData.thumbnail}
                      alt={programTitle}
                      className={styles.thumbnailImg}
                    />
                  </div>
                ) : (
                  <div className={styles.thumbnailWrapper}>
                    <div className={styles.placeholderThumb}>
                      <Sparkles size={36} style={{ marginBottom: 10, opacity: 0.9 }} />
                      <h3 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>{programTitle}</h3>
                      <span style={{ fontSize: 12, opacity: 0.85, marginTop: 4 }}>
                        {programData?.domain || 'Industrial training & internship'}
                      </span>
                    </div>
                  </div>
                )}

                <div style={{ marginBottom: '16px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 800, color: '#ea580c', textTransform: 'uppercase' }}>
                    Track: {programData?.domain || programData?.track || 'Engineering track'} &bull; {programData?.rawDuration || '2-month cohort'}
                  </span>
                  <h3 style={{ fontSize: '20px', fontWeight: 900, color: 'var(--text-main)', margin: '6px 0 8px' }}>
                    {programTitle}
                  </h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0, lineHeight: 1.6 }}>
                    {programData?.subtitle ||
                      'Hands-on live weekend training, 2 portfolio projects (Minor & Major), and 4 verified industry credentials.'}
                  </p>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', borderTop: '1px solid var(--border-light)', paddingTop: '14px' }}>
                  <span style={{ background: 'var(--bg-soft)', color: 'var(--brand-text)', padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 700 }}>
                    Live weekend batches (Sat &amp; Sun)
                  </span>
                  <span style={{ background: 'var(--success-light)', color: '#059669', padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 700 }}>
                    Free 2-month industrial internship
                  </span>
                  <span style={{ background: 'var(--purple-light)', color: '#7e22ce', padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 700 }}>
                    4 verified credentials + LOR
                  </span>
                </div>
              </section>

              {/* 3 Core Curriculum Inclusions */}
              <section className={styles.cardSection}>
                <div className={styles.cardHeader}>
                  <Layers size={20} color="#d97706" />
                  <h2 className={styles.cardTitle}>3 sections, one fee</h2>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div style={{ background: 'var(--bg-soft)', padding: '14px 16px', borderRadius: '10px', border: '1px solid var(--border-light)' }}>
                    <div style={{ fontWeight: 800, fontSize: '13px', color: 'var(--text-main)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Code size={15} color="#ea580c" />
                      1. {programData?.domain || 'Software'} training
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                      Live weekend lectures with senior architect mentors, coding challenges, system design and practical architecture.
                    </div>
                  </div>

                  <div style={{ background: 'var(--bg-soft)', padding: '14px 16px', borderRadius: '10px', border: '1px solid var(--border-light)' }}>
                    <div style={{ fontWeight: 800, fontSize: '13px', color: 'var(--text-main)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Layers size={15} color="#d97706" />
                      2. Minor project: {programData?.sections?.[1]?.projectTitle || 'Industry SaaS dashboard'}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                      Build clean UI components, theme switching, state sync, responsive views and automated tests.
                    </div>
                  </div>

                  <div style={{ background: 'var(--bg-soft)', padding: '14px 16px', borderRadius: '10px', border: '1px solid var(--border-light)' }}>
                    <div style={{ fontWeight: 800, fontSize: '13px', color: 'var(--text-main)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Zap size={15} color="#d97706" />
                      3. Major project: {programData?.sections?.[2]?.projectTitle || 'Scalable commercial platform'}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                      Cloud deployment, payment integration, database modeling and readiness for real production traffic.
                    </div>
                  </div>
                </div>
              </section>

              {/* 4 Credentials Guarantee */}
              <section className={styles.cardSection}>
                <div className={styles.cardHeader}>
                  <Award size={20} color="#d97706" />
                  <h2 className={styles.cardTitle}>4 verified credentials</h2>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', fontSize: '13px' }}>
                  <div style={{ padding: '12px', background: 'var(--bg-soft)', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
                    <strong>1. Letter of Recommendation (LOR)</strong>
                    <p style={{ margin: '4px 0 0', fontSize: '11px', color: 'var(--text-muted)' }}>
                      Signed by our technical architect &amp; BV founders
                    </p>
                  </div>
                  <div style={{ padding: '12px', background: 'var(--bg-soft)', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
                    <strong>2. 2-Month Internship Certificate</strong>
                    <p style={{ margin: '4px 0 0', fontSize: '11px', color: 'var(--text-muted)' }}>
                      Industrial experience, QR-verified
                    </p>
                  </div>
                  <div style={{ padding: '12px', background: 'var(--bg-soft)', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
                    <strong>3. Training Certification</strong>
                    <p style={{ margin: '4px 0 0', fontSize: '11px', color: 'var(--text-muted)' }}>
                      ISO 9001:2015 accredited course credential
                    </p>
                  </div>
                  <div style={{ padding: '12px', background: 'var(--bg-soft)', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
                    <strong>4. Production project badges</strong>
                    <p style={{ margin: '4px 0 0', fontSize: '11px', color: 'var(--text-muted)' }}>
                      Verified Minor &amp; Major GitHub portfolio
                    </p>
                  </div>
                </div>
              </section>
            </div>

            {/* Right Column: Order Summary & Checkout Card */}
            <div>
              <div className={styles.orderCard}>
                <h3 className={styles.orderTitle}>Order summary</h3>

                {/* User Status / Info */}
                {user ? (
                  <div className={styles.userStatusPill}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>Enrolling as <strong>{user.name || user.email}</strong></span>
                      <span style={{ color: '#059669', fontWeight: 800 }}>Signed in</span>
                    </div>
                  </div>
                ) : (
                  <div className={styles.studentFields}>
                    <div>
                      <label className={styles.fieldLabel}>Full name *</label>
                      <input
                        type="text"
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="e.g. Rahul Sharma"
                        className={styles.fieldInput}
                      />
                    </div>
                    <div>
                      <label className={styles.fieldLabel}>Email *</label>
                      <input
                        type="email"
                        value={studentEmail}
                        onChange={(e) => setStudentEmail(e.target.value)}
                        placeholder="e.g. rahul@gmail.com"
                        className={styles.fieldInput}
                      />
                    </div>
                    <div>
                      <label className={styles.fieldLabel}>WhatsApp or mobile number</label>
                      <input
                        type="tel"
                        value={studentPhone}
                        onChange={(e) => setStudentPhone(e.target.value)}
                        placeholder="e.g. 9876543210"
                        className={styles.fieldInput}
                      />
                    </div>
                  </div>
                )}

                {/* Itemized Pricing */}
                <div style={{ marginTop: '16px' }}>
                  {originalPrice > basePrice ? (
                    <>
                      <div className={styles.summaryRow}>
                        <span>{programTitle} (regular price)</span>
                        <span style={{ fontWeight: 600, color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                          ₹{originalPrice.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className={styles.summaryRow} style={{ color: '#059669' }}>
                        <span>Early-bird scholarship ({discountPercentage}% off)</span>
                        <span style={{ fontWeight: 700 }}>
                          -₹{(originalPrice - basePrice).toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className={styles.summaryRow}>
                        <span>Program fee</span>
                        <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                          ₹{basePrice.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className={styles.summaryRow}>
                      <span>{programTitle}</span>
                      <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                        ₹{basePrice.toLocaleString('en-IN')}
                      </span>
                    </div>
                  )}

                  <div className={styles.summaryRow}>
                    <span>2-month industrial internship</span>
                    <span style={{ fontWeight: 800, color: '#ea580c' }}>Free (₹0)</span>
                  </div>

                  <div className={styles.summaryRow}>
                    <span>4 certificates &amp; LOR</span>
                    <span style={{ fontWeight: 800, color: '#059669' }}>Free (₹0)</span>
                  </div>

                  {appliedCoupon && (
                    <div className={styles.summaryRow} style={{ color: '#059669', background: 'var(--success-light)', padding: '6px 8px', borderRadius: '6px' }}>
                      <span>Coupon ({appliedCoupon.code})</span>
                      <span style={{ fontWeight: 800 }}>-₹{appliedCoupon.discountAmount.toLocaleString('en-IN')}</span>
                    </div>
                  )}

                  <div className={styles.totalRow}>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-main)' }}>Total</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Includes 18% GST &amp; live lab access</div>
                    </div>
                    <div className={styles.totalAmount}>
                      ₹{payableAmount.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                {/* Coupon Box */}
                <div style={{ marginTop: '18px', borderTop: '1px solid var(--border-light)', paddingTop: '16px' }}>
                  <label className={styles.fieldLabel}>Promo or referral code</label>
                  {appliedCoupon ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--success-light)', border: '1px solid var(--success-border)', padding: '10px 12px', borderRadius: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Tag size={16} color="#059669" />
                        <span style={{ fontWeight: 800, color: 'var(--success-text)', fontSize: '13px' }}>{appliedCoupon.code} applied</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="text"
                        placeholder="Coupon code"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        className={styles.fieldInput}
                        style={{ textTransform: 'uppercase' }}
                      />
                      <button
                        type="button"
                        onClick={() => handleApplyCoupon(couponInput)}
                        disabled={couponLoading || !couponInput.trim()}
                        style={{
                          background: couponLoading || !couponInput.trim() ? 'var(--bg-muted)' : '#ea580c',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '10px',
                          padding: '0 18px',
                          fontWeight: 700,
                          fontSize: '13px',
                          cursor: couponLoading || !couponInput.trim() ? 'not-allowed' : 'pointer',
                          whiteSpace: 'nowrap',
                          transition: 'all 0.2s ease',
                        }}
                      >
                        {couponLoading ? 'Checking...' : 'Apply'}
                      </button>
                    </div>
                  )}

                  {couponError && (
                    <p style={{ color: '#ef4444', fontSize: '12px', margin: '6px 0 0', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <AlertCircle size={14} /> {couponError}
                    </p>
                  )}
                  {couponSuccess && (
                    <p style={{ color: '#059669', fontSize: '12px', margin: '6px 0 0', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <CheckCircle2 size={14} /> {couponSuccess}
                    </p>
                  )}
                </div>

                {/* Payment Method Selector */}
                <div style={{ marginTop: '18px', borderTop: '1px solid var(--border-light)', paddingTop: '16px' }}>
                  <label className={styles.fieldLabel}>Payment method</label>
                  <div className={styles.methodGrid}>
                    <div
                      className={`${styles.methodCard} ${selectedMethod === 'upi' ? styles.methodCardActive : ''}`}
                      onClick={() => setSelectedMethod('upi')}
                    >
                      <Smartphone size={18} color={selectedMethod === 'upi' ? '#ea580c' : 'var(--text-muted)'} />
                      <span>UPI / QR</span>
                    </div>

                    <div
                      className={`${styles.methodCard} ${selectedMethod === 'cards' ? styles.methodCardActive : ''}`}
                      onClick={() => setSelectedMethod('cards')}
                    >
                      <CreditCard size={18} color={selectedMethod === 'cards' ? '#ea580c' : 'var(--text-muted)'} />
                      <span>Cards / EMI</span>
                    </div>
                  </div>
                </div>

                {/* Error Banner */}
                {paymentError && (
                  <div style={{ background: 'var(--error-light)', border: '1px solid var(--error-border)', borderRadius: '10px', padding: '12px', margin: '16px 0', color: 'var(--error-text)', fontSize: '12px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <AlertCircle size={16} />
                    <span>{paymentError}</span>
                  </div>
                )}

                {/* Pay Button */}
                <button
                  type="button"
                  onClick={handleCheckoutClick}
                  disabled={paymentStep === 'initiating' || paymentStep === 'verifying'}
                  className={styles.buyNowBtn}
                  style={{
                    background:
                      paymentStep === 'initiating' || paymentStep === 'verifying'
                        ? '#a8a29e'
                        : 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
                  }}
                >
                  {paymentStep === 'initiating' ? (
                    <span>Opening secure payment…</span>
                  ) : paymentStep === 'verifying' ? (
                    <span>Verifying payment…</span>
                  ) : (
                    <>
                      <Zap size={18} />
                      <span>
                        Pay ₹{payableAmount.toLocaleString('en-IN')}
                      </span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>

                {/* Security Guarantees */}
                <div className={styles.securityGuarantees}>
                  <div className={styles.guaranteeItem}>
                    <ShieldCheck size={16} color="#059669" />
                    <span>Instant access to your LMS dashboard &amp; Slack</span>
                  </div>
                  <div className={styles.guaranteeItem}>
                    <FileCheck size={16} color="#ea580c" />
                    <span>4 accredited certificates with unique verification IDs</span>
                  </div>
                  <div className={styles.guaranteeItem}>
                    <Calendar size={16} color="#d97706" />
                    <span>Live weekend batches with lifetime recording access</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Guest Authentication Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={handleAuthSuccess}
        title="Sign in to enroll"
        subtitle={`Sign in or enter your details to enroll in ${programTitle}.`}
      />
    </div>
  );
}

export default function TrainingAndInternshipCheckoutPage() {
  return (
    <React.Suspense
      fallback={
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-soft)' }}>
          <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
            <p style={{ fontWeight: 700, fontSize: '16px' }}>Loading checkout…</p>
          </div>
        </div>
      }
    >
      <TrainingCheckoutContent />
    </React.Suspense>
  );
}
