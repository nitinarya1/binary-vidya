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
import { ArrowLeft } from 'lucide-react';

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
      : basePrice; // no saved list price: show the real price only, never an invented discount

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
          image: '/images/binary-vidya-icon.png?v=5',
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


  const inr = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
  const isBusy = paymentStep === 'initiating' || paymentStep === 'verifying';
  const programHref = programData?.slug
    ? `/training-and-internship?program=${encodeURIComponent(programData.slug)}#curriculum-deepdive`
    : '/training-and-internship';

  if (loadingProgram) {
    return (
      <div className={`${styles.page} ${styles.centered}`}>
        <BinaryLoadingCircle fullscreen={false} size={42} text="Loading checkout…" />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <main className={styles.main}>
        {paymentStep === 'success' && paymentReceipt ? (
          /* Receipt */
          <div className={styles.receiptBox}>
            <h1 className={styles.pageTitle}>You&apos;re enrolled</h1>
            <p className={styles.muted}>
              Your seat in <strong>{paymentReceipt.courseTitle}</strong> is confirmed.
            </p>

            <dl className={styles.receipt}>
              <div>
                <dt>Email</dt>
                <dd>{paymentReceipt.userEmail}</dd>
              </div>
              <div>
                <dt>Amount paid</dt>
                <dd>{inr(paymentReceipt.amount)} (incl. all taxes)</dd>
              </div>
              <div>
                <dt>2-month industrial internship</dt>
                <dd>Included, free</dd>
              </div>
              <div>
                <dt>Razorpay payment ID</dt>
                <dd className={styles.mono}>{paymentReceipt.paymentId}</dd>
              </div>
              <div>
                <dt>Order ID</dt>
                <dd className={styles.mono}>{paymentReceipt.orderId}</dd>
              </div>
              <div>
                <dt>Schedule</dt>
                <dd>Live weekend classes (Sat &amp; Sun)</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{paymentReceipt.date}</dd>
              </div>
            </dl>

            <div className={styles.receiptActions}>
              <button type="button" onClick={() => router.push('/my-learning')} className={styles.btnPrimary}>
                Go to My Learning
              </button>
              <button type="button" onClick={() => window.print()} className={styles.textButton}>
                Print receipt
              </button>
            </div>
          </div>
        ) : (
          <>
            <Link href={programHref} className={styles.backLink}>
              <ArrowLeft size={15} aria-hidden="true" /> Back to the program
            </Link>
            <h1 className={styles.pageTitle}>Checkout</h1>

            <div className={styles.grid}>
              {/* Program summary */}
              <div className={styles.summaryCol}>
                <section className={styles.program}>
                  {programData?.thumbnail && (
                    <img src={programData.thumbnail} alt="" className={styles.thumb} />
                  )}
                  <div>
                    <p className={styles.meta}>
                      {programData?.domain || programData?.track || 'Engineering track'} ·{' '}
                      {programData?.rawDuration || '2-month cohort'}
                    </p>
                    <h2 className={styles.programTitle}>{programTitle}</h2>
                    <p className={styles.bodyText}>
                      {programData?.subtitle ||
                        'Live weekend training, 2 portfolio projects (Minor and Major), and 4 verified credentials.'}
                    </p>
                  </div>
                </section>

                <section className={styles.block} aria-labelledby="covers-title">
                  <h2 id="covers-title" className={styles.blockTitle}>
                    What the fee covers
                  </h2>
                  <ol className={styles.steps}>
                    <li>
                      <h3>{programData?.domain || 'Software'} training</h3>
                      <p>
                        Live weekend classes with mentors, coding challenges, system design and practical
                        architecture.
                      </p>
                    </li>
                    <li>
                      <h3>Minor project: {programData?.sections?.[1]?.projectTitle || 'Industry SaaS dashboard'}</h3>
                      <p>UI components, theme switching, state sync, responsive views and automated tests.</p>
                    </li>
                    <li>
                      <h3>
                        Major project: {programData?.sections?.[2]?.projectTitle || 'Scalable commercial platform'}
                      </h3>
                      <p>Cloud deployment, payment integration, database modelling and production readiness.</p>
                    </li>
                  </ol>
                </section>

                <section className={styles.block} aria-labelledby="creds-title">
                  <h2 id="creds-title" className={styles.blockTitle}>
                    Credentials you receive
                  </h2>
                  <dl className={styles.creds}>
                    <div>
                      <dt>Letter of Recommendation (LOR)</dt>
                      <dd>Signed by our technical architect and the Binary Vidya founders</dd>
                    </div>
                    <div>
                      <dt>2-month internship certificate</dt>
                      <dd>Industrial experience, verifiable by QR code</dd>
                    </div>
                    <div>
                      <dt>Training certificate</dt>
                      <dd>ISO 9001:2015 accredited course credential</dd>
                    </div>
                    <div>
                      <dt>Project badges</dt>
                      <dd>Your Minor and Major GitHub projects, verified</dd>
                    </div>
                  </dl>
                </section>
              </div>

              {/* Order summary */}
              <aside className={styles.orderCol}>
                <div className={styles.orderCard}>
                  <h2 className={styles.blockTitle}>Order summary</h2>
                  <p className={styles.orderFor}>{programTitle}</p>

                  {user ? (
                    <p className={styles.signedIn}>
                      Enrolling as <strong>{user.name || user.email}</strong>
                    </p>
                  ) : (
                    <div className={styles.fields}>
                      <div>
                        <label htmlFor="co-name" className={styles.label}>
                          Full name
                        </label>
                        <input
                          id="co-name"
                          type="text"
                          value={studentName}
                          onChange={(e) => setStudentName(e.target.value)}
                          placeholder="e.g. Rahul Sharma"
                          autoComplete="name"
                          className={styles.input}
                        />
                      </div>
                      <div>
                        <label htmlFor="co-email" className={styles.label}>
                          Email
                        </label>
                        <input
                          id="co-email"
                          type="email"
                          value={studentEmail}
                          onChange={(e) => setStudentEmail(e.target.value)}
                          placeholder="e.g. rahul@gmail.com"
                          autoComplete="email"
                          className={styles.input}
                        />
                      </div>
                      <div>
                        <label htmlFor="co-phone" className={styles.label}>
                          WhatsApp or mobile number <span className={styles.optional}>(optional)</span>
                        </label>
                        <input
                          id="co-phone"
                          type="tel"
                          value={studentPhone}
                          onChange={(e) => setStudentPhone(e.target.value)}
                          placeholder="e.g. 9876543210"
                          autoComplete="tel"
                          className={styles.input}
                        />
                      </div>
                    </div>
                  )}

                  <dl className={styles.lines}>
                    {originalPrice > basePrice ? (
                      <>
                        <div>
                          <dt>Regular price</dt>
                          <dd>
                            <s>{inr(originalPrice)}</s>
                          </dd>
                        </div>
                        <div className={styles.lineSaving}>
                          <dt>Early-bird scholarship ({discountPercentage}% off)</dt>
                          <dd>-{inr(originalPrice - basePrice)}</dd>
                        </div>
                        <div>
                          <dt>Program fee</dt>
                          <dd>{inr(basePrice)}</dd>
                        </div>
                      </>
                    ) : (
                      <div>
                        <dt>{programTitle}</dt>
                        <dd>{inr(basePrice)}</dd>
                      </div>
                    )}
                    <div>
                      <dt>2-month industrial internship</dt>
                      <dd>Free</dd>
                    </div>
                    <div>
                      <dt>4 certificates and LOR</dt>
                      <dd>Free</dd>
                    </div>
                    {appliedCoupon && (
                      <div className={styles.lineSaving}>
                        <dt>Coupon ({appliedCoupon.code})</dt>
                        <dd>-{inr(appliedCoupon.discountAmount)}</dd>
                      </div>
                    )}
                    <div className={styles.lineTotal}>
                      <dt>
                        Total
                        <span>Includes 18% GST and live lab access</span>
                      </dt>
                      <dd>{inr(payableAmount)}</dd>
                    </div>
                  </dl>

                  {/* Coupon */}
                  <div className={styles.group}>
                    <label htmlFor="co-coupon" className={styles.label}>
                      Promo or referral code
                    </label>
                    {appliedCoupon ? (
                      <div className={styles.couponApplied}>
                        <span>{appliedCoupon.code} applied</span>
                        <button type="button" onClick={handleRemoveCoupon} className={styles.textButton}>
                          Remove
                        </button>
                      </div>
                    ) : (
                      <div className={styles.couponRow}>
                        <input
                          id="co-coupon"
                          type="text"
                          placeholder="Coupon code"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                          className={`${styles.input} ${styles.upper}`}
                        />
                        <button
                          type="button"
                          onClick={() => handleApplyCoupon(couponInput)}
                          disabled={couponLoading || !couponInput.trim()}
                          className={styles.btnSecondary}
                        >
                          {couponLoading ? 'Checking…' : 'Apply'}
                        </button>
                      </div>
                    )}
                    {couponError && (
                      <p className={styles.msgError} role="alert">
                        {couponError}
                      </p>
                    )}
                    {couponSuccess && <p className={styles.msgSuccess}>{couponSuccess}</p>}
                  </div>

                  {/* Payment method */}
                  <fieldset className={styles.group}>
                    <legend className={styles.label}>Payment method</legend>
                    <div className={styles.methods}>
                      <label className={`${styles.method} ${selectedMethod === 'upi' ? styles.methodActive : ''}`}>
                        <input
                          type="radio"
                          name="payment-method"
                          checked={selectedMethod === 'upi'}
                          onChange={() => setSelectedMethod('upi')}
                        />
                        UPI / QR
                      </label>
                      <label className={`${styles.method} ${selectedMethod === 'cards' ? styles.methodActive : ''}`}>
                        <input
                          type="radio"
                          name="payment-method"
                          checked={selectedMethod === 'cards'}
                          onChange={() => setSelectedMethod('cards')}
                        />
                        Cards / EMI
                      </label>
                    </div>
                  </fieldset>

                  {paymentError && (
                    <p className={styles.errorBox} role="alert">
                      {paymentError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handleCheckoutClick}
                    disabled={isBusy}
                    className={`${styles.btnPrimary} ${styles.payBtn}`}
                  >
                    {paymentStep === 'initiating'
                      ? 'Opening secure payment…'
                      : paymentStep === 'verifying'
                      ? 'Verifying payment…'
                      : `Pay ${inr(payableAmount)}`}
                  </button>

                  <ul className={styles.notes}>
                    <li>Payments are processed by Razorpay.</li>
                    <li>Access to your LMS dashboard and Slack right after payment.</li>
                    <li>4 accredited certificates with unique verification IDs.</li>
                    <li>Live weekend batches with lifetime recording access.</li>
                    <li>
                      By paying, you agree to our <Link href="/terms">Terms of use</Link>.
                    </li>
                  </ul>
                </div>
              </aside>
            </div>
          </>
        )}
      </main>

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
        <div className={`${styles.page} ${styles.centered}`}>
          <p className={styles.muted}>Loading checkout…</p>
        </div>
      }
    >
      <TrainingCheckoutContent />
    </React.Suspense>
  );
}
