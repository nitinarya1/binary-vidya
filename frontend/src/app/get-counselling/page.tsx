'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import styles from './counselling.module.css';

interface DomainOption {
  id: string;
  name: string;
  slug?: string;
  description?: string;
}

const DEFAULT_DOMAINS: string[] = [
  'Full Stack Development',
  'Data Science',
  'Data Analytics',
  'App Development',
  'Cyber Security',
  'Cloud / DevOps',
  'AI / ML',
  'Web Development',
  'Generative AI & LLM',
  'Prompt Engineering',
];

const EDUCATION_OPTIONS = [
  'B.Tech / B.E.',
  'BCA',
  'MCA',
  'B.Sc (CS / IT / Science)',
  'M.Sc (CS / IT)',
  'M.Tech / M.E.',
  'Diploma in Engineering',
  'Commerce / B.Com / BBA',
  'Other / Self-Taught',
];

const CURRENT_YEAR_OPTIONS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  'Final Year',
  'Just Graduated',
  'Working Professional',
];

export default function GetCounsellingPage() {
  const [domains, setDomains] = useState<DomainOption[]>([]);
  const [domainsLoading, setDomainsLoading] = useState(true);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    collegeName: '',
    education: '',
    branch: '',
    year: '',
    preferredDomain: '',
  });

  const [customDomain, setCustomDomain] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  // Fetch dynamic domains from database (CRUD by Lead Gen Team & CRM Admin)
  useEffect(() => {
    async function loadDomains() {
      try {
        const res = await fetch('/api/counselling/domains');
        const data = await res.json();
        if (data.success && Array.isArray(data.domains) && data.domains.length > 0) {
          setDomains(data.domains);
        } else {
          setDomains(DEFAULT_DOMAINS.map((name, i) => ({ id: `default-${i}`, name })));
        }
      } catch (err) {
        console.error('Failed to load dynamic domains, using defaults:', err);
        setDomains(DEFAULT_DOMAINS.map((name, i) => ({ id: `default-${i}`, name })));
      } finally {
        setDomainsLoading(false);
      }
    }
    loadDomains();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      setError('Enter your full name.');
      return;
    }

    const cleanPhone = formData.phone.trim().replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }

    const trimmedEmail = formData.email.trim();
    if (trimmedEmail && (!trimmedEmail.includes('@') || !trimmedEmail.includes('.'))) {
      setError('Enter a valid email, or leave it blank.');
      return;
    }

    if (!formData.collegeName.trim()) {
      setError('Enter your college or university.');
      return;
    }

    if (!formData.education) {
      setError('Choose your qualification.');
      return;
    }

    if (!formData.branch.trim()) {
      setError('Enter your branch or specialization.');
      return;
    }

    if (!formData.year) {
      setError('Choose your current year or status.');
      return;
    }

    if (!formData.preferredDomain) {
      setError('Choose an internship domain.');
      return;
    }

    const finalDomain =
      formData.preferredDomain === 'Other'
        ? customDomain.trim()
        : formData.preferredDomain;

    if (formData.preferredDomain === 'Other' && !finalDomain) {
      setError('Type the domain you\'re interested in.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          phone: cleanPhone,
          email: trimmedEmail || '',
          collegeName: formData.collegeName.trim(),
          education: formData.education,
          branch: formData.branch.trim(),
          year: formData.year,
          preferredDomain: finalDomain,
          course: finalDomain,
          source: 'verified_internship_application',
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSubmitted(true);
      } else {
        setError(data.message || 'We couldn\'t submit your application. Try again.');
      }
    } catch {
      setError('We couldn\'t connect. Check your internet and try again.');
    } finally {
      setLoading(false);
    }
  };

  const chosenDomain = formData.preferredDomain === 'Other' ? customDomain : formData.preferredDomain;

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <Link href="/" className={styles.brand}>
          <img src="/images/binary-vidya-icon-192.png?v=4" alt="" width={28} height={28} />
          <span>Binary Vidya</span>
        </Link>
      </header>

      <main className={styles.main}>
        {submitted ? (
          <div className={styles.card} role="status">
            <h1 className={styles.title}>Application received</h1>
            <p className={styles.lead}>
              Thanks, {formData.name}. A program coordinator will review your application for the{' '}
              <strong>{chosenDomain}</strong> internship and contact you by call or WhatsApp within 24 hours.
            </p>

            <dl className={styles.summary}>
              <div>
                <dt>Phone</dt>
                <dd>+91 {formData.phone}</dd>
              </div>
              {formData.email.trim() && (
                <div>
                  <dt>Email</dt>
                  <dd>{formData.email.trim()}</dd>
                </div>
              )}
              <div>
                <dt>Qualification</dt>
                <dd>
                  {formData.education} ({formData.branch})
                </dd>
              </div>
              <div>
                <dt>College</dt>
                <dd>{formData.collegeName}</dd>
              </div>
              <div>
                <dt>Domain</dt>
                <dd>{chosenDomain}</dd>
              </div>
            </dl>

            <div className={styles.actions}>
              <Link href="/training-and-internship" className={styles.btnPrimary}>
                See the internship program
              </Link>
              <button
                type="button"
                className={styles.textBtn}
                onClick={() => {
                  setSubmitted(false);
                  setFormData({
                    name: '',
                    email: '',
                    phone: '',
                    collegeName: '',
                    education: '',
                    branch: '',
                    year: '',
                    preferredDomain: '',
                  });
                }}
              >
                Submit another application
              </button>
            </div>
          </div>
        ) : (
          <div className={styles.card}>
            <h1 className={styles.title}>Apply for an internship</h1>
            <p className={styles.lead}>
              You work on a capstone project with a mentor and get a certificate anyone can verify online. Fill in
              your details and a program coordinator will call or WhatsApp you within 24 hours.
            </p>
            <p className={styles.credentials}>AICTE compliant · MSME registered · ISO 9001:2015 certified</p>

            {error && (
              <div className={styles.errorAlert} role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.row}>
                <div className={styles.field}>
                  <label htmlFor="gc-name" className={styles.label}>Full name</label>
                  <input
                    id="gc-name"
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Rahul Sharma"
                    autoComplete="name"
                    required
                    className={styles.input}
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="gc-email" className={styles.label}>
                    Email <span className={styles.optional}>(optional)</span>
                  </label>
                  <input
                    id="gc-email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="rahul@example.com"
                    autoComplete="email"
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.row}>
                <div className={styles.field}>
                  <label htmlFor="gc-phone" className={styles.label}>Mobile or WhatsApp number</label>
                  <div className={styles.phoneWrap}>
                    <span className={styles.phonePrefix}>+91</span>
                    <input
                      id="gc-phone"
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="98765 43210"
                      maxLength={10}
                      autoComplete="tel-national"
                      required
                      className={`${styles.input} ${styles.phoneInput}`}
                    />
                  </div>
                </div>

                <div className={styles.field}>
                  <label htmlFor="gc-college" className={styles.label}>College or university</label>
                  <input
                    id="gc-college"
                    type="text"
                    name="collegeName"
                    value={formData.collegeName}
                    onChange={handleChange}
                    placeholder="e.g. Delhi Technological University"
                    required
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.row}>
                <div className={styles.field}>
                  <label htmlFor="gc-education" className={styles.label}>Qualification</label>
                  <select
                    id="gc-education"
                    name="education"
                    value={formData.education}
                    onChange={handleChange}
                    required
                    className={`${styles.input} ${styles.select} ${formData.education ? '' : styles.placeholder}`}
                  >
                    <option value="">Select qualification</option>
                    {EDUCATION_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>

                <div className={styles.field}>
                  <label htmlFor="gc-branch" className={styles.label}>Branch or specialization</label>
                  <input
                    id="gc-branch"
                    type="text"
                    name="branch"
                    value={formData.branch}
                    onChange={handleChange}
                    placeholder="e.g. Computer Science, AI, ECE"
                    required
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.row}>
                <div className={styles.field}>
                  <label htmlFor="gc-year" className={styles.label}>Current year or status</label>
                  <select
                    id="gc-year"
                    name="year"
                    value={formData.year}
                    onChange={handleChange}
                    required
                    className={`${styles.input} ${styles.select} ${formData.year ? '' : styles.placeholder}`}
                  >
                    <option value="">Select year</option>
                    {CURRENT_YEAR_OPTIONS.map((yr) => (
                      <option key={yr} value={yr}>{yr}</option>
                    ))}
                  </select>
                </div>

                <div className={styles.field}>
                  <label htmlFor="gc-domain" className={styles.label}>Internship domain</label>
                  <select
                    id="gc-domain"
                    name="preferredDomain"
                    value={formData.preferredDomain}
                    onChange={(e) => {
                      handleChange(e);
                      if (e.target.value !== 'Other') {
                        setCustomDomain('');
                      }
                    }}
                    required
                    disabled={domainsLoading}
                    className={`${styles.input} ${styles.select} ${formData.preferredDomain ? '' : styles.placeholder}`}
                  >
                    <option value="">{domainsLoading ? 'Loading domains…' : 'Select a domain'}</option>
                    {domains
                      .filter((dom) => !dom.name.toLowerCase().startsWith('other'))
                      .map((dom) => (
                        <option key={dom.id || dom.name} value={dom.name}>
                          {dom.name}
                        </option>
                      ))}
                    <option value="Other">Other (type your own)</option>
                  </select>

                  {formData.preferredDomain === 'Other' && (
                    <div className={styles.subField}>
                      <label htmlFor="gc-custom-domain" className={styles.label}>Your domain</label>
                      <input
                        id="gc-custom-domain"
                        type="text"
                        name="customDomain"
                        value={customDomain}
                        onChange={(e) => {
                          setCustomDomain(e.target.value);
                          if (error) setError('');
                        }}
                        placeholder="e.g. Embedded Systems, Blockchain, UI/UX, VLSI"
                        required
                        autoFocus
                        className={styles.input}
                      />
                    </div>
                  )}
                </div>
              </div>

              <button type="submit" disabled={loading} className={styles.submitBtn}>
                {loading ? 'Submitting…' : 'Submit application'}
              </button>

              <p className={styles.formNote}>All fields are required unless marked optional.</p>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
