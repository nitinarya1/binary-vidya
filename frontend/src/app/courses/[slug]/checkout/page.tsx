'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import confetti from 'canvas-confetti';
import { useAuth } from '../../../../context/AuthContext';
import styles from './checkout.module.css';
import { AuthModal } from '../../../../components/AuthModal';
import BinaryLoadingCircle from '../../../../components/BinaryLoadingCircle';
import {
  ShieldCheck,
  Lock,
  BookOpen,
  Calendar,
  Award,
  Users,
  Sparkles,
  CheckCircle2,
  Clock,
  Layers,
  Video,
  ArrowRight,
  ChevronRight,
  User as UserIcon,
  HelpCircle,
  Building,
  AlertCircle,
  Printer,
  Smartphone,
  CreditCard,
  Building2,
  QrCode,
  Zap,
  Tag,
  Gift,
} from 'lucide-react';

interface CourseData {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  level: string;
  duration: string;
  price: number;
  instructor: string;
  thumbnail?: string;
  chapters?: any[];
  chaptersCount?: number;
  totalLessons?: number;
}

interface PaymentReceiptData {
  paymentId: string;
  orderId: string;
  amount: number;
  courseTitle: string;
  userEmail: string;
  date: string;
}

// Dynamically and safely loads official Razorpay Checkout SDK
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

function CourseCheckoutContent() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug as string;
  const { user } = useAuth();

  const [course, setCourse] = useState<CourseData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Authentication Modal
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Authentic Razorpay Payment States
  const [paymentStep, setPaymentStep] = useState<'idle' | 'initiating' | 'verifying' | 'success' | 'failed'>('idle');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentReceipt, setPaymentReceipt] = useState<PaymentReceiptData | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<'upi_qr' | 'cards_all'>('upi_qr');

  // Coupon States
  const searchParams = useSearchParams();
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

  // Validate and apply coupon
  const handleApplyCoupon = async (codeToApply: string) => {
    if (!course || !codeToApply.trim()) return;
    const cleanCode = codeToApply.trim().toUpperCase();

    try {
      setCouponLoading(true);
      setCouponError(null);
      setCouponSuccess(null);

      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: cleanCode,
          amount: course.price,
          itemType: 'course',
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'This coupon code isn’t valid.');
      }

      setAppliedCoupon({
        code: data.coupon.code,
        discountAmount: data.discountAmount,
        finalAmount: data.finalAmount,
        description: data.coupon.description,
      });
      setCouponInput(data.coupon.code);
      setCouponSuccess(`${data.coupon.code} applied. You save ₹${data.discountAmount.toLocaleString('en-IN')}.`);
      return true;
    } catch (err: any) {
      setCouponError(err.message || 'Couldn’t apply this coupon. Try again.');
      throw err;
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

  // Auto-apply if ?coupon=... is present in URL
  useEffect(() => {
    if (initialCoupon && course && !appliedCoupon) {
      handleApplyCoupon(initialCoupon);
    }
  }, [initialCoupon, course]);

  // Preload Razorpay Checkout SDK in background
  useEffect(() => {
    ensureRazorpayLoaded();
  }, []);

  useEffect(() => {
    async function fetchCourse() {
      if (!slug) return;
      try {
        setLoading(true);
        const res = await fetch(`/api/courses/${slug}`);
        const data = await res.json();
        if (data.success && data.course) {
          setCourse(data.course);
        } else {
          setErrorMsg(data.message || 'Course not found.');
        }
      } catch (err: any) {
        setErrorMsg('We couldn’t load this course. Try again.');
      } finally {
        setLoading(false);
      }
    }
    fetchCourse();
  }, [slug]);

  // Execute the authentic Razorpay checkout flow
  const triggerRazorpayPayment = useCallback(
    async (currentUser: any) => {
      if (!course) return;

      try {
        setPaymentStep('initiating');
        setPaymentError(null);

        // 1. Ensure Razorpay SDK is available
        const loaded = await ensureRazorpayLoaded();
        if (!loaded || typeof (window as any).Razorpay === 'undefined') {
          throw new Error('Payment couldn’t load. Check your connection and try again.');
        }

        // 2. Call backend to create official Razorpay order with test keys and optional coupon
        const orderRes = await fetch('/api/payment/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${(typeof window !== 'undefined' && localStorage.getItem('bv_token')) || ''}` },
          body: JSON.stringify({
            courseId: course.slug || course.id,
            userEmail: currentUser.email,
            userName: currentUser.name || 'Student',
            userId: currentUser.id || '',
            couponCode: appliedCoupon ? appliedCoupon.code : undefined,
          }),
        });

        const orderData = await orderRes.json();
        if (!orderData.success || (!orderData.orderId && !orderData.isFree)) {
          throw new Error(orderData.message || 'We couldn’t start your payment. Try again.');
        }

        // If coupon gave 100% discount (finalAmount === 0 or isFree), complete enrollment immediately without Razorpay
        if (orderData.isFree || orderData.finalAmount === 0) {
          setPaymentReceipt({
            paymentId: orderData.paymentId || `free_${Date.now()}`,
            orderId: orderData.orderId,
            amount: 0,
            courseTitle: course.title,
            userEmail: currentUser.email,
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

        // 3. Launch official Razorpay standard checkout modal
        const razorpayKey =
          orderData.keyId ||
          process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
          'rzp_test_Td7SsGbdScfViP';

        const options: any = {
          key: razorpayKey,
          amount: orderData.amount, // in paise
          currency: orderData.currency || 'INR',
          name: 'Binary Vidya',
          description: `Enrollment: ${course.title}`,
          image: 'https://binaryvidya.com/logo.png',
          order_id: orderData.orderId,
          config: {
            display: {
              blocks: {
                upi: {
                  name: 'UPI or QR code',
                  instruments: [
                    {
                      method: 'upi',
                      flows: ['qr', 'intent'],
                      apps: ['google_pay', 'phonepe', 'paytm', 'bhim'],
                    },
                  ],
                },
                cards: {
                  name: 'Cards & netbanking',
                  instruments: [
                    { method: 'card' },
                    { method: 'netbanking' },
                    { method: 'wallet' },
                  ],
                },
              },
              sequence:
                selectedMethod === 'upi_qr'
                  ? ['block.upi', 'block.cards']
                  : ['block.cards', 'block.upi'],
              preferences: {
                show_default_blocks: true,
              },
            },
          },
          handler: async function (response: any) {
            // Authentic Razorpay Signature verification
            setPaymentStep('verifying');
            try {
              const verifyRes = await fetch('/api/payment/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                  paymentMethod: selectedMethod === 'upi_qr' ? 'upi_qr' : 'cards',
                }),
              });

              const verifyData = await verifyRes.json();
              if (verifyData.success) {
                setPaymentReceipt({
                  paymentId: response.razorpay_payment_id,
                  orderId: response.razorpay_order_id,
                  amount: appliedCoupon ? appliedCoupon.finalAmount : course.price,
                  courseTitle: course.title,
                  userEmail: currentUser.email,
                  date: new Date().toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }),
                });
                setPaymentStep('success');

                // Confetti celebration
                try {
                  confetti({
                    particleCount: 140,
                    spread: 80,
                    origin: { y: 0.6 },
                  });
                } catch (cErr) {}
              } else {
                setPaymentStep('failed');
                setPaymentError(verifyData.message || 'We couldn’t verify your payment. Contact support if you were charged.');
              }
            } catch (err: any) {
              setPaymentStep('failed');
              setPaymentError(err.message || 'Network error while verifying your payment. Contact support if you were charged.');
            }
          },
          prefill: {
            name: currentUser.name || '',
            email: currentUser.email || '',
            contact: currentUser.phone || '9999999999',
            method: selectedMethod === 'upi_qr' ? 'upi' : 'card',
          },
          notes: {
            courseId: course.id,
            courseTitle: course.title,
            studentEmail: currentUser.email,
            selectedMethod: selectedMethod,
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
        setPaymentError(err.message || 'Couldn’t open payment. Try again.');
      }
    },
    [course, appliedCoupon, selectedMethod]
  );

  // Pre-filled guest details for direct link checkout
  const [guestEmail, setGuestEmail] = useState(user?.email || searchParams?.get('email') || '');
  const [guestName, setGuestName] = useState(user?.name || searchParams?.get('name') || '');
  const [guestPhone, setGuestPhone] = useState(user?.phone || searchParams?.get('phone') || '');

  useEffect(() => {
    if (user) {
      if (user.email) setGuestEmail(user.email);
      if (user.name) setGuestName(user.name);
      if (user.phone) setGuestPhone(user.phone);
    } else if (searchParams) {
      const qEmail = searchParams.get('email');
      const qName = searchParams.get('name');
      const qPhone = searchParams.get('phone');
      if (qEmail) setGuestEmail((prev) => prev || qEmail);
      if (qName) setGuestName((prev) => prev || qName);
      if (qPhone) setGuestPhone((prev) => prev || qPhone);
    }
  }, [user, searchParams]);

  // Handle CTA Click (supports instant 1-click direct link checkout)
  const handleProceedToPayment = () => {
    if (!user) {
      const emailToUse = guestEmail || searchParams?.get('email');
      if (emailToUse && emailToUse.includes('@')) {
        const guestUser = {
          email: emailToUse,
          name: guestName || searchParams?.get('name') || 'Student',
          phone: guestPhone || searchParams?.get('phone') || '9999999999',
        };
        triggerRazorpayPayment(guestUser);
        return;
      }
      // Prompt quick in-page sign-in / sign-up modal
      setShowAuthModal(true);
    } else {
      triggerRazorpayPayment(user);
    }
  };

  // Called when user completes login/register in AuthModal
  const handleAuthSuccess = (authenticatedUser: any) => {
    setShowAuthModal(false);
    triggerRazorpayPayment(authenticatedUser);
  };

  if (loading) {
    return (
      <div className={styles.container} style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <BinaryLoadingCircle fullscreen={false} size={42} text="Loading…" />
      </div>
    );
  }

  if (errorMsg || !course) {
    return (
      <div className={styles.container}>
        <div
          style={{
            maxWidth: '500px',
            margin: '80px auto',
            padding: '30px',
            background: 'var(--bg-card)',
            borderRadius: '16px',
            textAlign: 'center',
            border: '1px solid var(--border-light)',
          }}
        >
          <h3>{errorMsg || 'Course not found'}</h3>
          <Link href="/courses" style={{ color: '#ea580c', fontWeight: 700 }}>
            Back to courses
          </Link>
        </div>
      </div>
    );
  }

  const originalPrice = Math.round((course.price || 2999) * 2.2);
  const discountAmount = originalPrice - (course.price || 0);

  return (
    <div className={styles.container}>
      {/* Official Razorpay Standard Checkout SDK */}
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      {/* Top Checkout Navbar */}
      <nav className={styles.navbar}>
        <div className={styles.navWrapper}>
          <Link href="/" className={styles.brandLink}>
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

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div className={styles.secureBadge}>
              <ShieldCheck size={16} /> Secure checkout
            </div>
            <Link
              href={`/courses/${course.slug || course.id}`}
              style={{ fontSize: '13px', color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 600 }}
            >
              Back to course
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Container */}
      <main className={styles.mainLayout}>
        <div className={styles.checkoutGrid}>
          {/* Left Column: Details, Expiry & About Us */}
          <div>
            {/* 1. ABOUT THIS COURSE */}
            <section className={styles.cardSection}>
              <div className={styles.cardHeader}>
                <BookOpen size={20} color="#ea580c" />
                <h2 className={styles.cardTitle}>About this course</h2>
              </div>

              <div className={styles.courseSummaryRow}>
                <div className={styles.courseMiniThumb}>
                  {course.thumbnail ? (
                    <img src={course.thumbnail} alt={course.title} className={styles.miniThumbImg} />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        background: 'linear-gradient(135deg, #c2410c, #ea580c)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#fff',
                        fontSize: '12px',
                        fontWeight: 800,
                      }}
                    >
                      {course.category}
                    </div>
                  )}
                </div>

                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: '11px', fontWeight: 800, color: '#ea580c', textTransform: 'uppercase' }}>
                    {course.category} • {course.level}
                  </span>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-main)', margin: '4px 0 6px 0' }}>
                    {course.title}
                  </h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
                    {course.description}
                  </p>

                  <div className={styles.metaPillsRow}>
                    <span className={styles.metaPill}>
                      <Clock size={13} color="#ea580c" /> {course.duration && !course.duration.includes('Lecture') ? course.duration : 'Self-paced'}
                    </span>
                    <span>•</span>
                    <span className={styles.metaPill}>
                      <Award size={13} color="#059669" /> Verified certificate included
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '14px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                Instructor: <strong>{course.instructor || 'Binary Vidya Faculty'}</strong>
              </div>
            </section>

            {/* 2. AUTHENTIC PAYMENT GUARANTEE & METHODS */}
            <section className={styles.cardSection}>
              <div className={styles.cardHeader}>
                <ShieldCheck size={20} color="#d97706" />
                <h2 className={styles.cardTitle}>Secure payment</h2>
              </div>

              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 14px 0', lineHeight: 1.5 }}>
                Payments are end-to-end encrypted. We never store your card details, UPI PIN or banking passwords.
              </p>

              <div className={styles.validityGrid}>
                <div className={styles.validityBox}>
                  <div className={styles.validityLabel}>UPI</div>
                  <div className={styles.validityValue} style={{ color: '#d97706' }}>No extra fees</div>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Google Pay, PhonePe, Paytm, BHIM, Dynamic QR
                  </span>
                </div>

                <div className={styles.validityBox}>
                  <div className={styles.validityLabel}>Credit &amp; debit cards</div>
                  <div className={styles.validityValue} style={{ color: '#d97706' }}>3D Secure OTP</div>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Visa, MasterCard, RuPay, Maestro, Diners
                  </span>
                </div>

                <div className={styles.validityBox}>
                  <div className={styles.validityLabel}>Netbanking</div>
                  <div className={styles.validityValue} style={{ color: '#d97706' }}>50+ banks</div>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    HDFC, SBI, ICICI, Axis, Kotak, PNB &amp; more
                  </span>
                </div>

                <div className={styles.validityBox}>
                  <div className={styles.validityLabel}>Buyer protection</div>
                  <div className={styles.validityValue} style={{ color: '#059669' }}>100% risk-free</div>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    7-day money-back guarantee
                  </span>
                </div>
              </div>
            </section>

            {/* 3. EXPIRY DATE & ACCESS VALIDITY */}
            <section className={styles.cardSection}>
              <div className={styles.cardHeader}>
                <Calendar size={20} color="#059669" />
                <h2 className={styles.cardTitle}>Access that never expires</h2>
              </div>

              <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 14px 0' }}>
                Your access is permanent. Learn on your own schedule, with no expiry dates.
              </p>

              <div className={styles.validityGrid}>
                <div className={styles.validityBox}>
                  <div className={styles.validityLabel}>Course access</div>
                  <div className={styles.validityValue}>Lifetime access</div>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Never expires • Rewatch any lesson, anytime
                  </span>
                </div>

                <div className={styles.validityBox}>
                  <div className={styles.validityLabel}>Certificate</div>
                  <div className={styles.validityValue}>Valid for life</div>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Verifiable link for LinkedIn &amp; your CV
                  </span>
                </div>
              </div>
            </section>

            {/* 4. ABOUT US SECTION */}
            <section className={styles.cardSection}>
              <div className={styles.cardHeader}>
                <Building size={20} color="#ea580c" />
                <h2 className={styles.cardTitle}>About Binary Vidya</h2>
              </div>

              <div className={styles.aboutUsGrid}>
                <div className={styles.aboutUsBox}>
                  <div className={styles.aboutUsIcon}>
                    <Users size={18} />
                  </div>
                  <div>
                    <strong style={{ fontSize: '14px', color: 'var(--text-main)', display: 'block' }}>
                      15,000+ active engineers
                    </strong>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      A community of developers at top tech companies.
                    </span>
                  </div>
                </div>

                <div className={styles.aboutUsBox}>
                  <div className={styles.aboutUsIcon}>
                    <Award size={18} />
                  </div>
                  <div>
                    <strong style={{ fontSize: '14px', color: 'var(--text-main)', display: 'block' }}>
                      Verified credentials
                    </strong>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      Recognized technical assessments and verifiable badges.
                    </span>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Sticky Order Summary OR Authentic Verified Receipt */}
          <div>
            {paymentStep === 'success' && paymentReceipt ? (
              /* AUTHENTIC PAYMENT RECEIPT CARD */
              <div className={styles.receiptContainer}>
                <div className={styles.receiptIconWrap}>
                  <CheckCircle2 size={40} />
                </div>
                <h2 className={styles.receiptTitle}>Payment confirmed</h2>
                <p className={styles.receiptSubtitle}>
                  You&apos;re enrolled. Your course is ready in My Learning.
                </p>

                <div className={styles.receiptTable}>
                  <div className={styles.receiptRow}>
                    <span className={styles.receiptLabel}>Course</span>
                    <span className={styles.receiptValue}>{paymentReceipt.courseTitle}</span>
                  </div>
                  <div className={styles.receiptRow}>
                    <span className={styles.receiptLabel}>Amount paid</span>
                    <span className={styles.receiptValue} style={{ color: '#059669', fontSize: '15px' }}>
                      ₹{paymentReceipt.amount.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className={styles.receiptRow}>
                    <span className={styles.receiptLabel}>Payment ID</span>
                    <span className={styles.receiptValue} style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                      {paymentReceipt.paymentId}
                    </span>
                  </div>
                  <div className={styles.receiptRow}>
                    <span className={styles.receiptLabel}>Order ID</span>
                    <span className={styles.receiptValue} style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                      {paymentReceipt.orderId}
                    </span>
                  </div>
                  <div className={styles.receiptRow}>
                    <span className={styles.receiptLabel}>Account</span>
                    <span className={styles.receiptValue}>{paymentReceipt.userEmail}</span>
                  </div>
                  <div className={styles.receiptRow}>
                    <span className={styles.receiptLabel}>Date &amp; time</span>
                    <span className={styles.receiptValue}>{paymentReceipt.date}</span>
                  </div>
                  <div className={styles.receiptRow}>
                    <span className={styles.receiptLabel}>Access</span>
                    <span className={styles.receiptValue} style={{ color: '#ea580c' }}>
                      Lifetime access active
                    </span>
                  </div>
                </div>

                <div className={styles.receiptActions}>
                  <Link href="/lms" className={styles.startCourseBtn}>
                    Start learning <ArrowRight size={18} />
                  </Link>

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
              /* ORDER SUMMARY & AUTHENTIC RAZORPAY TRIGGER CARD */
              <div className={styles.orderCard}>
                <h3 className={styles.orderTitle}>Order summary</h3>

                {/* Razorpay Trust Badge */}
                <div className={styles.razorpayTrustBadge}>
                  <div className={styles.razorpayLogoText}>
                    <Zap size={15} color="#d97706" />
                    <span>Secured by Razorpay</span>
                  </div>
                  <span>PCI-DSS Level 1</span>
                </div>

                {/* User login status indicator */}
                <div className={styles.userStatusPill}>
                  {user ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <CheckCircle2 size={16} color="#059669" />
                      <span>
                        Signed in as <strong>{user.email}</strong>
                      </span>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)' }}>
                      <UserIcon size={16} />
                      <span>Checking out as guest. You&apos;ll sign in when you pay.</span>
                    </div>
                  )}
                </div>

                <div className={styles.summaryRow}>
                  <span>Original price</span>
                  <span style={{ textDecoration: 'line-through', color: 'var(--text-light)' }}>
                    ₹{originalPrice.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className={styles.summaryRow}>
                  <span style={{ color: '#059669', fontWeight: 600 }}>Scholarship discount</span>
                  <span style={{ color: '#059669', fontWeight: 700 }}>
                    -₹{discountAmount.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className={styles.summaryRow}>
                  <span>Lifetime lab &amp; code access</span>
                  <span style={{ color: '#059669', fontWeight: 700 }}>Free</span>
                </div>

                <div className={styles.summaryRow}>
                  <span>Certificate verification</span>
                  <span style={{ color: '#059669', fontWeight: 700 }}>Free</span>
                </div>

                {/* Dynamic Coupon Discount Row */}
                {appliedCoupon && (
                  <div
                    className={styles.summaryRow}
                    style={{
                      backgroundColor: 'var(--success-light)',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid var(--success-border)',
                      margin: '10px 0',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Sparkles size={15} color="#059669" />
                      <span style={{ color: 'var(--success-text)', fontWeight: 800 }}>
                        Coupon ({appliedCoupon.code})
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ color: '#059669', fontWeight: 800, fontSize: '14px' }}>
                        -₹{appliedCoupon.discountAmount.toLocaleString('en-IN')}
                      </span>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#ef4444',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: '2px 4px',
                          textDecoration: 'underline',
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}

                {/* Interactive Apply Promo Code Box */}
                <div
                  style={{
                    margin: '14px 0',
                    padding: '12px 14px',
                    background: 'rgba(var(--surface-rgb), 0.75)',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)',
                    borderRadius: '14px',
                    border: '1.5px solid rgba(245, 245, 244, 0.8)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: 'var(--text-secondary)',
                      marginBottom: '8px',
                    }}
                  >
                    <Tag size={14} color="#ea580c" />
                    <span>Have a coupon?</span>
                  </div>

                  {!appliedCoupon ? (
                    <div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          type="text"
                          placeholder="Coupon code"
                          value={couponInput}
                          onChange={(e) => {
                            setCouponInput(e.target.value.toUpperCase());
                            setCouponError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleApplyCoupon(couponInput);
                            }
                          }}
                          style={{
                            flex: 1,
                            padding: '9px 12px',
                            borderRadius: '8px',
                            border: couponError ? '1.5px solid #ef4444' : '1.5px solid rgba(245, 245, 244, 0.85)',
                            fontSize: '12px',
                            fontWeight: 700,
                            letterSpacing: '0.04em',
                            textTransform: 'uppercase',
                            outline: 'none',
                            backgroundColor: 'rgba(var(--surface-rgb), 0.9)',
                            backdropFilter: 'blur(6px)',
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => handleApplyCoupon(couponInput)}
                          disabled={!couponInput.trim() || couponLoading}
                          style={{
                            padding: '0 16px',
                            borderRadius: '8px',
                            background: !couponInput.trim() || couponLoading ? 'var(--bg-muted)' : '#ea580c',
                            color: '#ffffff',
                            fontSize: '12px',
                            fontWeight: 700,
                            border: 'none',
                            cursor: !couponInput.trim() || couponLoading ? 'not-allowed' : 'pointer',
                            transition: 'background 0.2s ease',
                          }}
                        >
                          {couponLoading ? 'Checking…' : 'Apply'}
                        </button>
                      </div>
                      {couponError && (
                        <div style={{ fontSize: '11px', color: '#dc2626', fontWeight: 600, marginTop: '6px' }}>
                          &bull; {couponError}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      style={{
                        fontSize: '12px',
                        color: '#059669',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      <CheckCircle2 size={15} color="#059669" />
                      <span>
                        Coupon <strong>{appliedCoupon.code}</strong> applied ({appliedCoupon.description || 'Discount active'})
                      </span>
                    </div>
                  )}
                </div>

                <div className={styles.totalRow}>
                  <div>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block' }}>
                      Total
                    </span>
                    <span style={{ fontSize: '11px', color: '#059669', fontWeight: 700 }}>
                      Includes all taxes
                    </span>
                  </div>
                  <div className={styles.totalAmount}>
                    ₹{((appliedCoupon ? appliedCoupon.finalAmount : (course.price || 0))).toLocaleString('en-IN')}
                  </div>
                </div>

                {/* Error Banner */}
                {paymentError && (
                  <div className={styles.errorBanner}>
                    <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>{paymentError}</div>
                  </div>
                )}

                {/* SELECT PAYMENT METHOD */}
                <div style={{ marginTop: '20px', marginBottom: '16px' }}>
                  <div
                    style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      color: 'var(--text-secondary)',
                      marginBottom: '10px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                    }}
                  >
                    Payment method
                  </div>

                  {/* 1. UPI & QR Code */}
                  <div
                    onClick={() => setSelectedMethod('upi_qr')}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '12px',
                      border: selectedMethod === 'upi_qr' ? '2px solid #d97706' : '1.5px solid var(--border-light)',
                      background: selectedMethod === 'upi_qr' ? 'var(--bg-soft)' : 'var(--bg-card)',
                      cursor: 'pointer',
                      marginBottom: '10px',
                      transition: 'all 0.15s ease',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div
                        style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: '8px',
                          background: selectedMethod === 'upi_qr' ? '#d97706' : 'var(--bg-subtle)',
                          color: selectedMethod === 'upi_qr' ? '#ffffff' : 'var(--text-muted)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <QrCode size={18} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '13px', color: 'var(--text-main)' }}>
                          UPI or QR code
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          Google Pay • PhonePe • Paytm • BHIM • Dynamic QR
                        </div>
                      </div>
                    </div>
                    <input
                      type="radio"
                      name="payment_method"
                      checked={selectedMethod === 'upi_qr'}
                      onChange={() => setSelectedMethod('upi_qr')}
                      style={{ accentColor: '#d97706', width: '16px', height: '16px', cursor: 'pointer' }}
                    />
                  </div>

                  {/* 2. Cards & NetBanking */}
                  <div
                    onClick={() => setSelectedMethod('cards_all')}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '12px',
                      border: selectedMethod === 'cards_all' ? '2px solid #ea580c' : '1.5px solid var(--border-light)',
                      background: selectedMethod === 'cards_all' ? 'var(--bg-soft)' : 'var(--bg-card)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div
                        style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: '8px',
                          background: selectedMethod === 'cards_all' ? '#ea580c' : 'var(--bg-subtle)',
                          color: selectedMethod === 'cards_all' ? '#ffffff' : 'var(--text-muted)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <CreditCard size={18} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '13px', color: 'var(--text-main)' }}>
                          Cards &amp; netbanking
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          Visa, MasterCard, RuPay, 50+ banks &amp; EMI
                        </div>
                      </div>
                    </div>
                    <input
                      type="radio"
                      name="payment_method"
                      checked={selectedMethod === 'cards_all'}
                      onChange={() => setSelectedMethod('cards_all')}
                      style={{ accentColor: '#ea580c', width: '16px', height: '16px', cursor: 'pointer' }}
                    />
                  </div>
                </div>

                {/* AUTHENTIC BUY NOW / PAY VIA RAZORPAY BUTTON */}
                {(() => {
                  const finalPayable = appliedCoupon ? appliedCoupon.finalAmount : (course?.price || 0);
                  const isFree = finalPayable === 0;

                  return (
                    <button
                      type="button"
                      onClick={handleProceedToPayment}
                      disabled={paymentStep === 'initiating' || paymentStep === 'verifying'}
                      className={styles.buyNowBtn}
                      style={{
                        opacity: paymentStep === 'initiating' || paymentStep === 'verifying' ? 0.85 : 1,
                        cursor: paymentStep === 'initiating' || paymentStep === 'verifying' ? 'not-allowed' : 'pointer',
                        background: isFree
                          ? 'linear-gradient(135deg, #059669 0%, #10b981 100%)'
                          : selectedMethod === 'upi_qr'
                          ? 'linear-gradient(135deg, #d97706 0%, #b45309 100%)'
                          : 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
                        boxShadow: isFree ? '0 10px 25px -5px rgba(16, 185, 129, 0.4)' : undefined,
                      }}
                    >
                      {paymentStep === 'initiating' ? (
                        <>
                          <div className={styles.spinner} />
                          <span>{isFree ? 'Enrolling you…' : 'Opening secure payment…'}</span>
                        </>
                      ) : paymentStep === 'verifying' ? (
                        <>
                          <div className={styles.spinner} />
                          <span>Confirming enrollment…</span>
                        </>
                      ) : isFree ? (
                        <>
                          <Sparkles size={18} />
                          <span>Enroll for free (₹0)</span>
                        </>
                      ) : selectedMethod === 'upi_qr' ? (
                        <>
                          <QrCode size={18} />
                          <span>Pay ₹{finalPayable.toLocaleString('en-IN')} with UPI</span>
                        </>
                      ) : (
                        <>
                          <CreditCard size={18} />
                          <span>Pay ₹{finalPayable.toLocaleString('en-IN')} with card or netbanking</span>
                        </>
                      )}
                    </button>
                  );
                })()}

                {/* Supported Methods Badges */}
                <div className={styles.methodsGrid}>
                  <span className={styles.methodBadge}>
                    <Smartphone size={13} color="#d97706" /> UPI apps
                  </span>
                  <span className={styles.methodBadge}>
                    <QrCode size={13} color="#059669" /> UPI QR
                  </span>
                  <span className={styles.methodBadge}>
                    <CreditCard size={13} color="#ea580c" /> Cards
                  </span>
                  <span className={styles.methodBadge}>
                    <Building2 size={13} color="#7c3aed" /> Netbanking
                  </span>
                </div>

                <div
                  style={{
                    marginTop: '14px',
                    textAlign: 'center',
                    fontSize: '11px',
                    color: 'var(--text-muted)',
                    lineHeight: 1.5,
                  }}
                >
                  🔒 Payments securely processed by Razorpay.
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* IN-PAGE AUTH MODAL (FOR GUEST CHECKOUT) */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={handleAuthSuccess}
        title="Sign in to enroll"
        subtitle={`Sign in or create an account to enroll in ${course?.title || 'this course'}.`}
      />
    </div>
  );
}

export default function CourseCheckoutPage() {
  return (
    <React.Suspense
      fallback={
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-light)' }}>
          Loading checkout…
        </div>
      }
    >
      <CourseCheckoutContent />
    </React.Suspense>
  );
}
