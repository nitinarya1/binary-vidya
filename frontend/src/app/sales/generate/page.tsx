'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCrm } from '../../../context/CrmContext';
import { CrmSidebar } from '../../../components/crm/CrmSidebar';
import styles from '../sales-tools.module.css';
import { ArrowRight, ExternalLink } from 'lucide-react';

interface DomainOption {
  id: string;
  name: string;
  slug?: string;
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

export default function GenerateLeadPage() {
  const { crmUser, loading } = useCrm();
  const router = useRouter();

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
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [lastLead, setLastLead] = useState<any>(null);

  useEffect(() => {
    if (!loading && !crmUser) {
      router.replace('/sales/login');
    }
  }, [loading, crmUser, router]);

  // Fetch dynamic domains from database (synchronized with get-counselling)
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
      } catch {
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
      setError('Please enter the student\'s full name.');
      return;
    }

    const cleanPhone = formData.phone.trim().replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      setError('Please provide a valid 10-digit mobile number.');
      return;
    }

    const trimmedEmail = formData.email.trim();
    if (trimmedEmail && (!trimmedEmail.includes('@') || !trimmedEmail.includes('.'))) {
      setError('Please provide a valid email address or leave it blank.');
      return;
    }

    if (!formData.collegeName.trim()) {
      setError('Please enter the college or university name.');
      return;
    }

    if (!formData.education) {
      setError('Please select an education qualification.');
      return;
    }

    if (!formData.branch.trim()) {
      setError('Please enter the branch or specialization.');
      return;
    }

    if (!formData.year) {
      setError('Please select the current year of study / status.');
      return;
    }

    if (!formData.preferredDomain) {
      setError('Please select a preferred internship domain.');
      return;
    }

    const finalDomain =
      formData.preferredDomain === 'Other'
        ? customDomain.trim()
        : formData.preferredDomain;

    if (formData.preferredDomain === 'Other' && !finalDomain) {
      setError('Please specify the domain name in the text box.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/crm/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: formData.name.trim(),
          phone: cleanPhone,
          email: trimmedEmail || undefined,
          course: finalDomain,
          collegeName: formData.collegeName.trim(),
          year: formData.year,
          branch: formData.education
            ? `${formData.education} | ${formData.branch.trim()}`
            : formData.branch.trim(),
          source: 'manual_lead_generation',
          status: 'new',
          temperature: 'hot',
        }),
      });

      const data = await res.json();
      if (data.success) {
        setLastLead({
          name: formData.name.trim(),
          phone: cleanPhone,
          email: trimmedEmail,
          collegeName: formData.collegeName.trim(),
          education: formData.education,
          branch: formData.branch.trim(),
          year: formData.year,
          domain: finalDomain,
        });
        setSubmitted(true);
      } else {
        setError(data.message || 'Failed to create lead. Please check the details and try again.');
      }
    } catch {
      setError('Network connection error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !crmUser) {
    return <div className={styles.loadingScreen}>Loading...</div>;
  }

  const resetForm = () => {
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
    setCustomDomain('');
    setLastLead(null);
  };

  return (
    <div className={styles.pageWrapper}>
      <CrmSidebar />

      <main className={styles.mainContent}>
        <div className={styles.narrow}>
          <div className={styles.pageHead}>
            <div>
              <h1 className={styles.pageTitle}>Add a student lead</h1>
              <p className={styles.pageIntro}>
                Leads added here go straight into the calling queue, marked as new and hot.
              </p>
            </div>

            <div className={styles.headActions}>
              <Link href="/sales/leads" className={styles.textLink}>
                Calling queue
              </Link>
              <a
                href="/get-counselling"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.textLink}
              >
                Public form
                <ExternalLink size={13} />
              </a>
            </div>
          </div>

          {submitted && lastLead ? (
            <section className={`${styles.panel} ${styles.panelBody}`}>
              <h2 className={`${styles.panelTitle} ${styles.spacedTitle}`}>Lead added to the calling queue</h2>
              <p className={styles.successText}>
                <strong>{lastLead.name}</strong> is now in the calling queue for <strong>{lastLead.domain}</strong>.
              </p>

              <dl className={styles.summary}>
                <div className={styles.summaryRow}>
                  <dt>Phone</dt>
                  <dd>+91 {lastLead.phone}</dd>
                </div>
                {lastLead.email && (
                  <div className={styles.summaryRow}>
                    <dt>Email</dt>
                    <dd>{lastLead.email}</dd>
                  </div>
                )}
                <div className={styles.summaryRow}>
                  <dt>Qualification</dt>
                  <dd>
                    {lastLead.education} ({lastLead.branch})
                  </dd>
                </div>
                <div className={styles.summaryRow}>
                  <dt>College</dt>
                  <dd>{lastLead.collegeName}</dd>
                </div>
                <div className={styles.summaryRow}>
                  <dt>Year / status</dt>
                  <dd>{lastLead.year}</dd>
                </div>
                <div className={styles.summaryRow}>
                  <dt>Internship domain</dt>
                  <dd>{lastLead.domain}</dd>
                </div>
              </dl>

              <div className={styles.successActions}>
                <Link href="/sales/leads" className={styles.primaryBtn}>
                  Open calling queue
                </Link>
                <button type="button" onClick={resetForm} className={styles.textBtn}>
                  Add another lead
                  <ArrowRight size={14} />
                </button>
              </div>
            </section>
          ) : (
            <section className={`${styles.panel} ${styles.panelBody}`}>
              {error && (
                <div className={styles.noticeError} role="alert">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className={styles.form}>
                <div className={styles.formGridWide}>
                  <div>
                    <label className={styles.label} htmlFor="lead-name">
                      Full name <span className={styles.required}>*</span>
                    </label>
                    <input
                      id="lead-name"
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="e.g. Rahul Sharma"
                      required
                      className={styles.input}
                    />
                  </div>

                  <div>
                    <label className={styles.label} htmlFor="lead-email">
                      Email <span className={styles.optional}>(optional)</span>
                    </label>
                    <input
                      id="lead-email"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="rahul@example.com"
                      className={styles.input}
                    />
                  </div>
                </div>

                <div className={styles.formGridWide}>
                  <div>
                    <label className={styles.label} htmlFor="lead-phone">
                      Mobile / WhatsApp number <span className={styles.required}>*</span>
                    </label>
                    <div className={styles.phoneWrap}>
                      <span className={styles.phonePrefix}>+91</span>
                      <input
                        id="lead-phone"
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="98765 43210"
                        maxLength={10}
                        required
                        className={`${styles.input} ${styles.phoneInput}`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={styles.label} htmlFor="lead-college">
                      College / university <span className={styles.required}>*</span>
                    </label>
                    <input
                      id="lead-college"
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

                <div className={styles.formGridWide}>
                  <div>
                    <label className={styles.label} htmlFor="lead-education">
                      Qualification <span className={styles.required}>*</span>
                    </label>
                    <select
                      id="lead-education"
                      name="education"
                      value={formData.education}
                      onChange={handleChange}
                      required
                      className={`${styles.input} ${formData.education ? '' : styles.inputEmpty}`}
                    >
                      <option value="">Select qualification</option>
                      {EDUCATION_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={styles.label} htmlFor="lead-branch">
                      Branch / specialisation <span className={styles.required}>*</span>
                    </label>
                    <input
                      id="lead-branch"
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

                <div className={styles.formGridWide}>
                  <div>
                    <label className={styles.label} htmlFor="lead-year">
                      Current year / status <span className={styles.required}>*</span>
                    </label>
                    <select
                      id="lead-year"
                      name="year"
                      value={formData.year}
                      onChange={handleChange}
                      required
                      className={`${styles.input} ${formData.year ? '' : styles.inputEmpty}`}
                    >
                      <option value="">Select year</option>
                      {CURRENT_YEAR_OPTIONS.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={styles.label} htmlFor="lead-domain">
                      Preferred internship domain <span className={styles.required}>*</span>
                    </label>
                    <select
                      id="lead-domain"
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
                      className={`${styles.input} ${formData.preferredDomain ? '' : styles.inputEmpty}`}
                    >
                      <option value="">{domainsLoading ? 'Loading domains...' : 'Select domain'}</option>
                      {domains
                        .filter((dom) => !dom.name.toLowerCase().startsWith('other'))
                        .map((dom) => (
                          <option key={dom.id || dom.name} value={dom.name}>
                            {dom.name}
                          </option>
                        ))}
                      <option value="Other">Other (type it in)</option>
                    </select>

                    {formData.preferredDomain === 'Other' && (
                      <div className={styles.subField}>
                        <label className={styles.label} htmlFor="lead-custom-domain">
                          Domain name <span className={styles.required}>*</span>
                        </label>
                        <input
                          id="lead-custom-domain"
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

                <button
                  type="submit"
                  disabled={submitting}
                  className={`${styles.primaryBtn} ${styles.fullWidth}`}
                >
                  {submitting ? 'Adding lead...' : 'Add lead to calling queue'}
                </button>
              </form>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
