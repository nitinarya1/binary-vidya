'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import styles from '../../components/OfferPage.module.css';
import Footer from '../../components/Footer';
import { AuthModal } from '../../components/AuthModal';
import { useAuth } from '../../context/AuthContext';
import { PLACEMENT_PREP_PACK as PACK } from '../../lib/placementPrep';

type Step = 'idle' | 'initiating' | 'verifying' | 'success' | 'failed';
type Applied = { code: string; discountAmount: number; finalAmount: number; savingsText?: string };

const inr = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const loadRazorpay = (): Promise<boolean> =>
  new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if ((window as any).Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });

const authHeader = () => ({
  Authorization: `Bearer ${(typeof window !== 'undefined' && localStorage.getItem('bv_token')) || ''}`,
});

function PlacementPrepContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const [couponInput, setCouponInput] = useState('');
  const [applied, setApplied] = useState<Applied | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [step, setStep] = useState<Step>('idle');
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ paymentId: string; amount: number } | null>(null);
  const [showAuth, setShowAuth] = useState(false);

  const applyCoupon = useCallback(async (raw: string) => {
    const code = raw.trim().toUpperCase();
    if (!code) return;
    setCouponMsg(null);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, amount: PACK.price, itemType: 'course' }),
      });
      const data = await res.json();
      if (!data.success) {
        setApplied(null);
        setCouponMsg(data.message || 'That coupon is not valid.');
        return;
      }
      setApplied({
        code: data.coupon.code,
        discountAmount: data.discountAmount,
        finalAmount: data.finalAmount,
        savingsText: data.coupon.savingsText,
      });
    } catch {
      setCouponMsg("Couldn't check that coupon. Try again.");
    }
  }, []);

  // A coupon in the link (for example from the skill test result) is applied automatically.
  useEffect(() => {
    const fromLink = searchParams?.get('coupon');
    if (fromLink) {
      setCouponInput(fromLink.toUpperCase());
      applyCoupon(fromLink);
    }
  }, [searchParams, applyCoupon]);

  const payable = applied ? applied.finalAmount : PACK.price;

  const pay = useCallback(
    async (payer: any) => {
      try {
        setStep('initiating');
        setError(null);
        if (!(await loadRazorpay())) throw new Error("Couldn't load payments. Check your connection and try again.");

        const res = await fetch('/api/payment/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeader() },
          body: JSON.stringify({ courseId: PACK.slug, couponCode: applied?.code }),
        });
        const order = await res.json();
        if (!order.success) throw new Error(order.message || "We couldn't start your payment. Try again.");

        if (order.isFree) {
          setReceipt({ paymentId: order.paymentId, amount: 0 });
          setStep('success');
          return;
        }

        const rzp = new (window as any).Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency || 'INR',
          name: 'Binary Vidya',
          description: PACK.title,
          image: '/images/binary-vidya-icon.png?v=5',
          order_id: order.orderId,
          prefill: { name: payer?.name || '', email: payer?.email || '', contact: payer?.phone || '' },
          theme: { color: '#ea580c' },
          handler: async (resp: any) => {
            setStep('verifying');
            try {
              const vr = await fetch('/api/payment/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  razorpayOrderId: resp.razorpay_order_id,
                  razorpayPaymentId: resp.razorpay_payment_id,
                  razorpaySignature: resp.razorpay_signature,
                }),
              });
              const v = await vr.json();
              if (!v.success) throw new Error(v.message || "We couldn't verify your payment.");
              setReceipt({ paymentId: resp.razorpay_payment_id, amount: order.finalAmount });
              setStep('success');
            } catch (e: any) {
              setStep('failed');
              setError(e.message || 'Payment verification failed. Contact support with your payment ID.');
            }
          },
          modal: { ondismiss: () => setStep('idle') },
        });
        rzp.on('payment.failed', (r: any) => {
          setStep('failed');
          setError(r.error?.description || 'Your payment was declined or cancelled.');
        });
        rzp.open();
      } catch (e: any) {
        setStep('failed');
        setError(e.message || "Couldn't open the payment window. Try again.");
      }
    },
    [applied]
  );

  const onBuy = () => (user ? pay(user) : setShowAuth(true));
  const busy = step === 'initiating' || step === 'verifying';
  const savePct = Math.round(((PACK.originalPrice - PACK.price) / PACK.originalPrice) * 100);

  return (
    <>
      <main className={styles.page}>
        <section className={styles.hero}>
          <div className={`${styles.wrap} ${styles.heroGrid}`}>
            <div>
              <span className={styles.eyebrow}>For final-year students and freshers</span>
              <h1 className={styles.title}>Walk into your placement interviews already prepared</h1>
              <p className={styles.lead}>
                Two mock interviews with working engineers, a line-by-line resume and LinkedIn review, and the 150
                questions freshers actually get asked. Finish it in 30 days.
              </p>
              <p className={styles.small}>
                Not sure where you stand? <Link href="/skill-test">Take the free skill test</Link> first and unlock a
                discount.
              </p>
            </div>

            <aside className={styles.box} aria-label="Buy the Placement Prep Pack">
              {step === 'success' && receipt ? (
                <div>
                  <p className={styles.success} role="status">
                    You're in. A confirmation email is on its way.
                  </p>
                  <p className={styles.small}>
                    Our placement team will call you within 1 working day to book your mock interviews.
                    <br />
                    Payment ID: {receipt.paymentId}
                    <br />
                    Amount paid: {inr(receipt.amount)}
                  </p>
                  <div className={styles.actions}>
                    <Link href="/skill-test" className={styles.btnGhost}>
                      Practise with the skill test
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  <div className={styles.priceRow}>
                    <span className={styles.price}>{inr(payable)}</span>
                    <span className={styles.strike}>{inr(PACK.originalPrice)}</span>
                    <span className={styles.saveTag}>{applied ? 'Coupon applied' : `${savePct}% off`}</span>
                  </div>
                  <p className={styles.small}>One-time payment, all taxes included.</p>

                  <div className={styles.summary}>
                    <div>
                      <span>{PACK.title}</span>
                      <span>{inr(PACK.price)}</span>
                    </div>
                    {applied && (
                      <div>
                        <span>Coupon ({applied.code})</span>
                        <span>-{inr(applied.discountAmount)}</span>
                      </div>
                    )}
                    <div className={styles.total}>
                      <span>You pay</span>
                      <span>{inr(payable)}</span>
                    </div>
                  </div>

                  <form
                    className={styles.field}
                    onSubmit={(e) => {
                      e.preventDefault();
                      applyCoupon(couponInput);
                    }}
                  >
                    <label className={styles.label} htmlFor="prep-coupon">
                      Coupon code
                    </label>
                    <div className={styles.couponRow}>
                      <input
                        id="prep-coupon"
                        className={styles.input}
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="SKILL-XXXXXX"
                        autoComplete="off"
                      />
                      <button type="submit" className={styles.btnGhost} disabled={!couponInput.trim()}>
                        Apply
                      </button>
                    </div>
                    {couponMsg && <p className={styles.error} role="alert">{couponMsg}</p>}
                  </form>

                  {error && (
                    <p className={styles.error} role="alert" style={{ marginTop: 14 }}>
                      {error}
                    </p>
                  )}

                  <button
                    type="button"
                    className={`${styles.btn} ${styles.full}`}
                    style={{ marginTop: 16 }}
                    onClick={onBuy}
                    disabled={busy}
                  >
                    {step === 'initiating'
                      ? 'Opening payment…'
                      : step === 'verifying'
                      ? 'Confirming payment…'
                      : `Get the pack for ${inr(payable)}`}
                  </button>
                  <p className={styles.small} style={{ textAlign: 'center' }}>
                    Payments by Razorpay. By paying, you agree to our <Link href="/terms">Terms of use</Link>.
                  </p>
                </>
              )}
            </aside>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.wrap}>
            <h2 className={styles.h2}>What's included</h2>
            <div className={styles.cards}>
              {PACK.includes.map((item) => (
                <div key={item.title} className={styles.card}>
                  <p className={styles.cardTitle}>{item.title}</p>
                  <p className={styles.cardText}>{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.wrap}>
            <h2 className={styles.h2}>How it works</h2>
            <ol className={styles.steps}>
              {PACK.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
        </section>
      </main>
      <Footer />

      <AuthModal
        isOpen={showAuth}
        onClose={() => setShowAuth(false)}
        onSuccess={(u: any) => {
          setShowAuth(false);
          pay(u);
        }}
        title="Sign in to buy"
        subtitle="Your pack and receipts are linked to your account."
      />
    </>
  );
}

export default function PlacementPrepPage() {
  return (
    <React.Suspense fallback={null}>
      <PlacementPrepContent />
    </React.Suspense>
  );
}
