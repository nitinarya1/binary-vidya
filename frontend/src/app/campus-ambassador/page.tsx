'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import styles from '../../components/OfferPage.module.css';
import Footer from '../../components/Footer';
import { useAuth } from '../../context/AuthContext';

const PERKS = [
  { title: '10% on every enrollment', text: 'You earn 10% of what each student pays with your code, paid to your UPI every month.' },
  { title: 'Your friends save 10%', text: 'Your personal code gives anyone at your college 10% off any program.' },
  { title: 'Certificate and LOR', text: 'A verifiable ambassador certificate, and a letter of recommendation after 3 months.' },
  { title: 'Free course access', text: 'Refer 5 paid students and pick any self-paced course for free.' },
  { title: 'Top ambassador rewards', text: 'The best ambassador each month gets goodies and a shout-out on our page.' },
  { title: 'Real experience', text: 'Run events, talk to students and build marketing and leadership skills for your CV.' },
];

const STEPS = [
  'Fill in the form below. It takes 2 minutes.',
  'Our team calls you within 3 working days for a short chat.',
  'Once selected, you get your personal referral code and a starter kit with posters and messages to share.',
  'Share your code with classmates, clubs and WhatsApp groups. We track every enrollment that uses it.',
  'Get paid every month, and collect your certificate and rewards.',
];

const FAQS = [
  { q: 'Who can apply?', a: 'Any college student in India, from any year or branch. You don\'t need to be a Binary Vidya student.' },
  { q: 'Is there a fee?', a: 'No. Joining is free.' },
  { q: 'How much time does it take?', a: 'Two to four hours a week, whenever suits you.' },
  { q: 'When do I get paid?', a: 'By the 10th of each month, for enrollments in the month before, once the student\'s payment is confirmed.' },
];

const YEARS = ['1st year', '2nd year', '3rd year', '4th year', 'Postgraduate'];

export default function CampusAmbassadorPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({ name: '', phone: '', email: '', collegeName: '', branch: '', year: '', social: '', why: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || user.name || '', email: f.email || user.email || '', phone: f.phone || user.phone || '' }));
  }, [user]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus('sending');
    try {
      const res = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          email: form.email,
          collegeName: form.collegeName,
          branch: form.branch,
          year: form.year,
          preferredDomain: 'Campus Ambassador',
          source: 'campus_ambassador',
          note: `Ambassador application. Instagram/LinkedIn: ${form.social || 'not given'}. Why: ${form.why || 'not given'}`,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.success) throw new Error(d.message || "We couldn't send your application. Try again.");
      setMessage(d.message);
      setStatus('done');
    } catch (err: any) {
      setError(err.message);
      setStatus('idle');
    }
  };

  return (
    <>
      <main className={styles.page}>
        <section className={styles.hero}>
          <div className={styles.wrap}>
            <span className={styles.eyebrow}>Student Ambassador Program</span>
            <h1 className={styles.title}>Represent Binary Vidya at your college, and earn while you study</h1>
            <p className={styles.lead}>
              Help classmates find the right course or internship. You get your own referral code, 10% of every
              enrollment it brings in, a certificate and a letter of recommendation.
            </p>
            <div className={styles.actions}>
              <a href="#apply" className={styles.btn}>
                Apply now
              </a>
              <Link href="/skill-test" className={styles.btnGhost}>
                Try the free skill test
              </Link>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.wrap}>
            <h2 className={styles.h2}>What you get</h2>
            <div className={styles.cards}>
              {PERKS.map((p) => (
                <div key={p.title} className={styles.card}>
                  <p className={styles.cardTitle}>{p.title}</p>
                  <p className={styles.cardText}>{p.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.wrap}>
            <h2 className={styles.h2}>How it works</h2>
            <ol className={styles.steps}>
              {STEPS.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
        </section>

        <section className={styles.section} id="apply" style={{ scrollMarginTop: 72 }}>
          <div className={`${styles.wrap} ${styles.narrow}`}>
            <h2 className={styles.h2}>Apply to be an ambassador</h2>
            {status === 'done' ? (
              <p className={styles.success} role="status">{message}</p>
            ) : (
              <form className={`${styles.form} ${styles.box}`} onSubmit={submit}>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="ca-name">Full name</label>
                  <input id="ca-name" className={styles.input} required autoComplete="name" value={form.name} onChange={set('name')} />
                </div>
                <div className={styles.row2}>
                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="ca-phone">Mobile / WhatsApp</label>
                    <input id="ca-phone" className={styles.input} required type="tel" inputMode="numeric" autoComplete="tel" placeholder="10-digit number" value={form.phone} onChange={set('phone')} />
                  </div>
                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="ca-email">Email</label>
                    <input id="ca-email" className={styles.input} required type="email" autoComplete="email" value={form.email} onChange={set('email')} />
                  </div>
                </div>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="ca-college">College name and city</label>
                  <input id="ca-college" className={styles.input} required value={form.collegeName} onChange={set('collegeName')} />
                </div>
                <div className={styles.row2}>
                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="ca-branch">Branch / degree</label>
                    <input id="ca-branch" className={styles.input} required placeholder="e.g. B.Tech CSE" value={form.branch} onChange={set('branch')} />
                  </div>
                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="ca-year">Year</label>
                    <select id="ca-year" className={styles.select} required value={form.year} onChange={set('year')}>
                      <option value="" disabled>Select year</option>
                      {YEARS.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="ca-social">Instagram or LinkedIn profile (optional)</label>
                  <input id="ca-social" className={styles.input} placeholder="Link or @handle" value={form.social} onChange={set('social')} maxLength={200} />
                </div>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="ca-why">Why would you be a good ambassador?</label>
                  <textarea
                    id="ca-why"
                    className={styles.textarea}
                    required
                    maxLength={600}
                    placeholder="Clubs you're part of, events you've run, how many students you can reach…"
                    value={form.why}
                    onChange={set('why')}
                  />
                </div>
                {error && <p className={styles.error} role="alert">{error}</p>}
                <button type="submit" className={`${styles.btn} ${styles.full}`} disabled={status === 'sending'}>
                  {status === 'sending' ? 'Sending…' : 'Send application'}
                </button>
                <p className={styles.small}>
                  We use these details as described in our <Link href="/privacy-policy">Privacy policy</Link>.
                </p>
              </form>
            )}
          </div>
        </section>

        <section className={styles.section}>
          <div className={`${styles.wrap} ${styles.narrow}`}>
            <h2 className={styles.h2}>Questions</h2>
            <div className={styles.cards} style={{ gridTemplateColumns: '1fr' }}>
              {FAQS.map((f) => (
                <div key={f.q} className={styles.card}>
                  <p className={styles.cardTitle}>{f.q}</p>
                  <p className={styles.cardText}>{f.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
