'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import styles from '../../components/OfferPage.module.css';
import Footer from '../../components/Footer';
import { useAuth } from '../../context/AuthContext';

type Track = { id: string; label: string; blurb: string; count: number };
type Test = { id: string; label: string; minutes: number; questions: { q: string; options: string[] }[] };
type Result = {
  correct: number;
  total: number;
  percent: number;
  level: string;
  results: boolean[];
  recommend: string;
  coupon: { code: string; discount: number; maxDiscount: number; validUntil: string };
};
type Phase = 'pick' | 'loading' | 'test' | 'details' | 'submitting' | 'result';

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function SkillTestPage() {
  const { user } = useAuth();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [phase, setPhase] = useState<Phase>('pick');
  const [test, setTest] = useState<Test | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/skill-test')
      .then((r) => r.json())
      .then((d) => d.success && setTracks(d.tracks))
      .catch(() => setError("Couldn't load the tests. Refresh the page to try again."));
  }, []);

  useEffect(() => {
    if (user) setForm((f) => ({ name: f.name || user.name || '', phone: f.phone || user.phone || '', email: f.email || user.email || '' }));
  }, [user]);

  const scrollTop = () => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const finishTest = useCallback((auto = false) => {
    setTimedOut(auto);
    setPhase('details');
    scrollTop();
  }, []);

  // Countdown while the test is open; time up moves straight to the details step.
  useEffect(() => {
    if (phase !== 'test') return;
    if (secondsLeft <= 0) {
      finishTest(true);
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, secondsLeft, finishTest]);

  const startTrack = async (id: string) => {
    setError(null);
    setPhase('loading');
    try {
      const d = await fetch(`/api/skill-test?track=${encodeURIComponent(id)}`).then((r) => r.json());
      if (!d.success) throw new Error(d.message);
      setTest(d.test);
      setAnswers(new Array(d.test.questions.length).fill(null));
      setSecondsLeft(d.test.minutes * 60);
      setPhase('test');
      scrollTop();
    } catch {
      setError("Couldn't start that test. Try again.");
      setPhase('pick');
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!test) return;
    setError(null);
    setPhase('submitting');
    try {
      const res = await fetch('/api/skill-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ track: test.id, answers, ...form }),
      });
      const d = await res.json();
      if (!d.success) throw new Error(d.message || "We couldn't score your test. Try again.");
      setResult(d);
      setPhase('result');
      scrollTop();
    } catch (err: any) {
      setError(err.message);
      setPhase('details');
    }
  };

  const answered = answers.filter((a) => a !== null).length;

  const copyCode = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.coupon.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <>
      <main className={styles.page}>
        <div ref={topRef} style={{ scrollMarginTop: 80 }} />

        {(phase === 'pick' || phase === 'loading') && (
          <>
            <section className={styles.hero}>
              <div className={styles.wrap}>
                <span className={styles.eyebrow}>Free · 15 minutes · Instant score</span>
                <h1 className={styles.title}>Find out where your skills stand, and earn up to 30% off</h1>
                <p className={styles.lead}>
                  Pick a track and answer 15 multiple-choice questions. You get your score straight away, plus a
                  discount coupon on any Binary Vidya program. The better you score, the bigger the discount.
                </p>

                {error && <p className={styles.error} role="alert" style={{ marginTop: 20 }}>{error}</p>}

                <div className={styles.trackGrid}>
                  {tracks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={styles.trackBtn}
                      onClick={() => startTrack(t.id)}
                      disabled={phase === 'loading'}
                    >
                      <p className={styles.cardTitle}>{t.label}</p>
                      <p className={styles.cardText}>{t.blurb}</p>
                      <p className={styles.small}>{t.count} questions · Start →</p>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className={styles.section}>
              <div className={styles.wrap}>
                <h2 className={styles.h2}>Your reward</h2>
                <div className={styles.cards}>
                  <div className={styles.card}>
                    <p className={styles.cardTitle}>Score 80% or more</p>
                    <p className={styles.cardText}>30% off any program</p>
                  </div>
                  <div className={styles.card}>
                    <p className={styles.cardTitle}>Score 50–79%</p>
                    <p className={styles.cardText}>20% off any program</p>
                  </div>
                  <div className={styles.card}>
                    <p className={styles.cardTitle}>Below 50%</p>
                    <p className={styles.cardText}>10% off, so you can start learning now</p>
                  </div>
                </div>
                <p className={styles.small} style={{ marginTop: 14 }}>
                  Coupons work once, on training & internship, self-paced courses or the Placement Prep Pack, for 48
                  hours. The discount is capped at ₹3,000.
                </p>
              </div>
            </section>
          </>
        )}

        {phase === 'test' && test && (
          <section className={styles.section}>
            <div className={`${styles.wrap} ${styles.narrow}`}>
              <h1 className={styles.h2} style={{ marginBottom: 8 }}>{test.label}</h1>
              <div className={styles.testBar}>
                <span>
                  {answered} of {test.questions.length} answered
                </span>
                <span className={`${styles.timer} ${secondsLeft < 60 ? styles.timerLow : ''}`} aria-live="off">
                  {fmt(secondsLeft)} left
                </span>
              </div>
              <div className={styles.progress} aria-hidden="true">
                <span style={{ width: `${(answered / test.questions.length) * 100}%` }} />
              </div>

              {test.questions.map((q, i) => (
                <fieldset key={i} className={styles.question} style={{ border: 'none', borderBottom: '1px solid var(--border-light)' }}>
                  <legend className={styles.qText}>
                    <span className={styles.qNum}>{i + 1}.</span>
                    {q.q}
                  </legend>
                  <div className={styles.options}>
                    {q.options.map((opt, j) => (
                      <label key={j} className={`${styles.option} ${answers[i] === j ? styles.optionChecked : ''}`}>
                        <input
                          type="radio"
                          name={`q${i}`}
                          checked={answers[i] === j}
                          onChange={() => setAnswers((a) => a.map((v, k) => (k === i ? j : v)))}
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}

              <div className={styles.actions}>
                <button type="button" className={styles.btn} onClick={() => finishTest(false)}>
                  Finish test
                </button>
                {answered < test.questions.length && (
                  <p className={styles.small} style={{ alignSelf: 'center' }}>
                    {test.questions.length - answered} unanswered. They'll count as wrong.
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {(phase === 'details' || phase === 'submitting') && test && (
          <section className={styles.section}>
            <div className={`${styles.wrap} ${styles.narrow}`}>
              <h1 className={styles.h2}>{timedOut ? "Time's up. Your answers are saved." : 'Test finished'}</h1>
              <p className={styles.lead} style={{ marginTop: 0, marginBottom: 24 }}>
                Tell us where to send your score and coupon. A mentor may call to talk you through your result.
              </p>
              <form className={`${styles.form} ${styles.box}`} onSubmit={submit}>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="st-name">Full name</label>
                  <input
                    id="st-name"
                    className={styles.input}
                    required
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className={styles.row2}>
                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="st-phone">Mobile number</label>
                    <input
                      id="st-phone"
                      className={styles.input}
                      required
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      placeholder="10-digit number"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="st-email">Email</label>
                    <input
                      id="st-email"
                      className={styles.input}
                      required
                      type="email"
                      autoComplete="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                </div>
                {error && <p className={styles.error} role="alert">{error}</p>}
                <button type="submit" className={`${styles.btn} ${styles.full}`} disabled={phase === 'submitting'}>
                  {phase === 'submitting' ? 'Scoring your test…' : 'See my score and coupon'}
                </button>
                <p className={styles.small}>
                  We use these details as described in our <Link href="/privacy-policy">Privacy policy</Link>.
                </p>
              </form>
            </div>
          </section>
        )}

        {phase === 'result' && result && test && (
          <>
            <section className={styles.hero}>
              <div className={`${styles.wrap} ${styles.narrow}`}>
                <span className={styles.eyebrow}>{test.label}</span>
                <p className={styles.scoreBig}>{result.percent}%</p>
                <p className={styles.lead}>
                  You got {result.correct} of {result.total} right. Level: <strong>{result.level}</strong>.
                </p>

                <div className={styles.couponCard}>
                  <p className={styles.cardTitle} style={{ fontSize: 20 }}>
                    You've unlocked {result.coupon.discount}% off
                  </p>
                  <p className={styles.cardText}>
                    Use it once on any program, up to ₹{result.coupon.maxDiscount.toLocaleString('en-IN')} off. Valid
                    until{' '}
                    {new Date(result.coupon.validUntil).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}.
                  </p>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span className={styles.couponCode}>{result.coupon.code}</span>
                    <button type="button" className={styles.btnGhost} onClick={copyCode} style={{ marginTop: 10 }}>
                      {copied ? 'Copied' : 'Copy code'}
                    </button>
                  </div>

                  <div className={styles.offerGrid}>
                    <Link
                      className={styles.offerLink}
                      href={`/training-and-internship/checkout?coupon=${encodeURIComponent(result.coupon.code)}`}
                    >
                      <p className={styles.cardTitle}>Training & 2-month internship</p>
                      <p className={styles.cardText}>Live weekend classes, projects and 4 certificates. Coupon applied.</p>
                    </Link>
                    <Link
                      className={styles.offerLink}
                      href={`/placement-prep?coupon=${encodeURIComponent(result.coupon.code)}`}
                    >
                      <p className={styles.cardTitle}>Placement Prep Pack</p>
                      <p className={styles.cardText}>Mock interviews, resume and LinkedIn review. Coupon applied.</p>
                    </Link>
                    <Link className={styles.offerLink} href="/courses">
                      <p className={styles.cardTitle}>Self-paced courses</p>
                      <p className={styles.cardText}>Pick a course and enter the code at checkout.</p>
                    </Link>
                  </div>
                </div>
              </div>
            </section>

            <section className={styles.section}>
              <div className={`${styles.wrap} ${styles.narrow}`}>
                <h2 className={styles.h2}>Your answers</h2>
                <p className={styles.small} style={{ marginBottom: 8 }}>
                  Want to know the right answers and where to improve? Our mentor will go through them with you on
                  the call.
                </p>
                {test.questions.map((q, i) => (
                  <div key={i} className={styles.question}>
                    <p className={styles.qText}>
                      <span className={styles.qNum}>{i + 1}.</span>
                      {q.q}
                    </p>
                    <div className={styles.options}>
                      <p className={`${styles.option} ${result.results[i] ? styles.optionRight : styles.optionWrong}`}>
                        {answers[i] === null ? 'Not answered' : q.options[answers[i] as number]}
                        <span style={{ marginLeft: 'auto', fontWeight: 600 }}>{result.results[i] ? 'Correct' : 'Wrong'}</span>
                      </p>
                    </div>
                  </div>
                ))}
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.btnGhost}
                    onClick={() => {
                      setResult(null);
                      setTest(null);
                      setPhase('pick');
                      scrollTop();
                    }}
                  >
                    Try another track
                  </button>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
