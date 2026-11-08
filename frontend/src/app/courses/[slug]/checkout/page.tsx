'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useParams, useSearchParams } from 'next/navigation';
import confetti from 'canvas-confetti';
import { useAuth } from '../../../../context/AuthContext';
import styles from './checkout.module.css';
import { AuthModal } from '../../../../components/AuthModal';
import BinaryLoadingCircle from '../../../../components/BinaryLoadingCircle';
import { ChevronLeft } from 'lucide-react';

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
          image: 'https://binaryvidya.com/images/binary-vidya-icon.png',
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
      <div className={styles.centered}>
        <BinaryLoadingCircle fullscreen={false} size={42} text="Loading…" />
      </div>
    );
  }

  if (errorMsg || !course) {
    return (
      <div className={styles.wrap}>
        <div className={styles.notFound}>
          <h1 className={styles.notFoundTitle}>{errorMsg || 'Course not found'}</h1>
          <Link href="/courses" className={styles.textLink}>
            Back to courses
          </Link>
        </div>
      </div>
    );
  }

  const coursePrice = course.price || 0;
  const finalPayable = appliedCoupon ? appliedCoupon.finalAmount : coursePrice;
  const isFree = finalPayable === 0;
  const isBusy = paymentStep === 'initiating' || paymentStep === 'verifying';
  const duration = course.duration && !course.duration.includes('Lecture') ? course.duration : 'Self-paced';

  return (
    <div className={styles.page}>
      {/* Official Razorpay Standard Checkout SDK */}
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <main className={styles.wrap}>
        <Link href={`/courses/${course.slug || course.id}`} className={styles.backLink}>
          <ChevronLeft size={16} aria-hidden="true" /> Back to course
        </Link>
        <h1 className={styles.pageTitle}>Checkout</h1>

        <div className={styles.grid}>
          {/* Left: what you are buying */}
          <div className={styles.details}>
            <section className={styles.courseRow}>
              <div className={styles.thumb}>
                {course.thumbnail ? (
                  <img src={course.thumbnail} alt="" />
                ) : (
                  <span className={styles.thumbFallback}>{course.category}</span>
                )}
              </div>
              <div className={styles.courseInfo}>
                <p className={styles.meta}>
                  {course.category}
                  {course.level ? ` · ${course.level}` : ''}
                </p>
                <h2 className={styles.courseTitle}>{course.title}</h2>
                <p className={styles.courseDesc}>{course.description}</p>
              </div>
            </section>

            <section className={styles.block}>
              <h2 className={styles.blockTitle}>What you get</h2>
              <dl className={styles.facts}>
                <div>
                  <dt>Instructor</dt>
                  <dd>{course.instructor || 'Binary Vidya Faculty'}</dd>
                </div>
                <div>
                  <dt>Duration</dt>
                  <dd>{duration}</dd>
                </div>
                <div>
                  <dt>Access</dt>
                  <dd>Lifetime. Rewatch any lesson whenever you like.</dd>
                </div>
                <div>
                  <dt>Certificate</dt>
                  <dd>Valid for life, with a verification link for LinkedIn and your CV.</dd>
                </div>
                <div>
                  <dt>Refunds</dt>
                  <dd>Full refund within 7 days of purchase.</dd>
                </div>
              </dl>
            </section>

            <section className={styles.block}>
              <h2 className={styles.blockTitle}>Payment</h2>
              <p className={styles.bodyText}>
                Payments are handled by Razorpay. You can pay with UPI (Google Pay, PhonePe, Paytm, BHIM or a QR
                code), a credit or debit card, or netbanking. We never see or store your card details, UPI PIN or
                banking password.
              </p>
            </section>
          </div>

          {/* Right: order summary or receipt */}
          <div className={styles.side}>
            {paymentStep === 'success' && paymentReceipt ? (
              <div className={styles.panel}>
                <h2 className={styles.panelTitle}>Payment confirmed</h2>
                <p className={styles.receiptLead}>You&apos;re enrolled. The course is ready in My Learning.</p>

                <dl className={styles.receipt}>
                  <div>
                    <dt>Course</dt>
                    <dd>{paymentReceipt.courseTitle}</dd>
                  </div>
                  <div>
                    <dt>Amount paid</dt>
                    <dd>₹{paymentReceipt.amount.toLocaleString('en-IN')}</dd>
                  </div>
                  <div>
                    <dt>Payment ID</dt>
                    <dd className={styles.mono}>{paymentReceipt.paymentId}</dd>
                  </div>
                  <div>
                    <dt>Order ID</dt>
                    <dd className={styles.mono}>{paymentReceipt.orderId}</dd>
                  </div>
                  <div>
                    <dt>Account</dt>
                    <dd>{paymentReceipt.userEmail}</dd>
                  </div>
                  <div>
                    <dt>Date</dt>
                    <dd>{paymentReceipt.date}</dd>
                  </div>
                </dl>

                <Link href="/my-learning" className={`${styles.primaryBtn} ${styles.fullBtn}`}>
                  Start learning
                </Link>
                <button type="button" onClick={() => window.print()} className={styles.printBtn}>
                  Print receipt
                </button>
              </div>
            ) : (
              <div className={styles.panel}>
                <h2 className={styles.panelTitle}>Order summary</h2>

                <p className={styles.account}>
                  {user ? (
                    <>
                      Signed in as <strong>{user.email}</strong>
                    </>
                  ) : (
                    <>Checking out as a guest. You&apos;ll sign in when you pay.</>
                  )}
                </p>

                <div className={styles.line}>
                  <span>Course price</span>
                  <span>{coursePrice > 0 ? `₹${coursePrice.toLocaleString('en-IN')}` : 'Free'}</span>
                </div>

                {appliedCoupon && (
                  <div className={`${styles.line} ${styles.discountLine}`}>
                    <span>
                      Coupon {appliedCoupon.code}
                      <button type="button" onClick={handleRemoveCoupon} className={styles.removeBtn}>
                        Remove
                      </button>
                    </span>
                    <span>-₹{appliedCoupon.discountAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}

                <div className={styles.coupon}>
                  {!appliedCoupon ? (
                    <>
                      <label htmlFor="coupon-code" className={styles.couponLabel}>
                        Coupon code
                      </label>
                      <div className={styles.couponRow}>
                        <input
                          id="coupon-code"
                          type="text"
                          placeholder="Enter code"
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
                          className={`${styles.input} ${couponError ? styles.inputError : ''}`}
                          aria-invalid={!!couponError}
                        />
                        <button
                          type="button"
                          onClick={() => handleApplyCoupon(couponInput)}
                          disabled={!couponInput.trim() || couponLoading}
                          className={styles.applyBtn}
                        >
                          {couponLoading ? 'Checking…' : 'Apply'}
                        </button>
                      </div>
                      {couponError && <p className={styles.fieldError}>{couponError}</p>}
                    </>
                  ) : (
                    <p className={styles.couponApplied}>
                      {couponSuccess || `${appliedCoupon.code} applied.`}
                      {appliedCoupon.description ? ` ${appliedCoupon.description}` : ''}
                    </p>
                  )}
                </div>

                <div className={styles.total}>
                  <div>
                    <span className={styles.totalLabel}>Total</span>
                    <span className={styles.totalNote}>Includes all taxes</span>
                  </div>
                  <span className={styles.totalAmount}>₹{finalPayable.toLocaleString('en-IN')}</span>
                </div>

                {paymentError && (
                  <div className={styles.errorBanner} role="alert">
                    {paymentError}
                  </div>
                )}

                {!isFree && (
                  <fieldset className={styles.methods}>
                    <legend className={styles.methodsLegend}>Pay with</legend>
                    <label className={`${styles.method} ${selectedMethod === 'upi_qr' ? styles.methodActive : ''}`}>
                      <input
                        type="radio"
                        name="payment_method"
                        checked={selectedMethod === 'upi_qr'}
                        onChange={() => setSelectedMethod('upi_qr')}
                      />
                      <span>
                        <span className={styles.methodName}>UPI or QR code</span>
                        <span className={styles.methodHint}>Google Pay, PhonePe, Paytm, BHIM</span>
                      </span>
                    </label>
                    <label className={`${styles.method} ${selectedMethod === 'cards_all' ? styles.methodActive : ''}`}>
                      <input
                        type="radio"
                        name="payment_method"
                        checked={selectedMethod === 'cards_all'}
                        onChange={() => setSelectedMethod('cards_all')}
                      />
                      <span>
                        <span className={styles.methodName}>Card or netbanking</span>
                        <span className={styles.methodHint}>Visa, Mastercard, RuPay, netbanking, wallets</span>
                      </span>
                    </label>
                  </fieldset>
                )}

                <button
                  type="button"
                  onClick={handleProceedToPayment}
                  disabled={isBusy}
                  className={`${styles.primaryBtn} ${styles.fullBtn} ${styles.payBtn}`}
                >
                  {paymentStep === 'initiating' ? (
                    <>
                      <span className={styles.spinner} aria-hidden="true" />
                      {isFree ? 'Enrolling you…' : 'Opening payment…'}
                    </>
                  ) : paymentStep === 'verifying' ? (
                    <>
                      <span className={styles.spinner} aria-hidden="true" />
                      Confirming enrollment…
                    </>
                  ) : isFree ? (
                    'Enroll for free'
                  ) : selectedMethod === 'upi_qr' ? (
                    `Pay ₹${finalPayable.toLocaleString('en-IN')} with UPI`
                  ) : (
                    `Pay ₹${finalPayable.toLocaleString('en-IN')}`
                  )}
                </button>

                <p className={styles.footnote}>Payments are processed securely by Razorpay.</p>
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
        <div className={styles.centered}>Loading checkout…</div>
      }
    >
      <CourseCheckoutContent />
    </React.Suspense>
  );
}
