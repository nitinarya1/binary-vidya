'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  User,
  Mail,
  Phone,
  Building2,
  GraduationCap,
  Compass,
  Calendar,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Clock,
  HelpCircle,
  Award,
  CheckCircle,
} from 'lucide-react';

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

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: 'var(--bg-card)',
      color: 'var(--text-main)',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: "var(--font-jakarta), var(--font-outfit), -apple-system, sans-serif",
      overflowX: 'hidden',
      maxWidth: '100vw',
      width: '100%',
    }}>
      {/* Main Content Container */}
      <main style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 16px 48px',
        boxSizing: 'border-box',
        width: '100%',
      }}>
        <div style={{
          width: '100%',
          maxWidth: '700px',
          margin: '0 auto',
          boxSizing: 'border-box',
        }}>

          {submitted ? (
            /* Catchy Success State */
            <div style={{
              backgroundColor: 'var(--bg-card)',
              borderRadius: '24px',
              padding: '40px 24px',
              textAlign: 'center',
              boxShadow: '0 20px 45px -10px rgba(234, 88, 12, 0.12), 0 0 0 1px #f5f5f4',
              animation: 'fadeIn 0.3s ease-out',
            }}>
              <div style={{
                width: '72px',
                height: '72px',
                borderRadius: '50%',
                backgroundColor: 'var(--success-light)',
                border: '2px solid var(--success-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 20px',
                color: '#059669',
              }}>
                <CheckCircle2 size={42} strokeWidth={2.5} />
              </div>

              <h2 style={{
                fontSize: '26px',
                fontWeight: 900,
                color: 'var(--text-main)',
                marginBottom: '10px',
                letterSpacing: '-0.02em',
              }}>
                Application received
              </h2>

              <p style={{
                fontSize: '15px',
                color: 'var(--text-secondary)',
                lineHeight: 1.6,
                maxWidth: '520px',
                margin: '0 auto 24px',
              }}>
                Hi <strong>{formData.name}</strong>, your application for the <strong>{formData.preferredDomain === 'Other' ? customDomain : formData.preferredDomain}</strong> AICTE, MSME &amp; ISO 9001:2015 verified internship is in. Our program coordinator will review it and reach out by call or WhatsApp within <strong>24 hours</strong>.
              </p>

              <div style={{
                backgroundColor: 'var(--bg-soft)',
                borderRadius: '16px',
                padding: '16px 20px',
                border: '1px solid var(--border-light)',
                maxWidth: '460px',
                margin: '0 auto 28px',
                textAlign: 'left',
                fontSize: '13px',
                color: 'var(--text-secondary)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}>
                <div><strong>Phone:</strong> +91 {formData.phone}</div>
                {formData.email.trim() && <div><strong>Email:</strong> {formData.email.trim()}</div>}
                <div><strong>Qualification:</strong> {formData.education} ({formData.branch})</div>
                <div><strong>College:</strong> {formData.collegeName}</div>
                <div><strong>Domain:</strong> {formData.preferredDomain === 'Other' ? customDomain : formData.preferredDomain}</div>
                <div><strong>Certifications:</strong> AICTE Compliant • MSME Registered • ISO 9001:2015</div>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link
                  href="/training-and-internship"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '12px 24px',
                    borderRadius: '12px',
                    backgroundColor: '#ea580c',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '14px',
                    textDecoration: 'none',
                    boxShadow: '0 4px 14px rgba(234, 88, 12, 0.3)',
                  }}
                >
                  Explore programs
                  <ArrowRight size={16} />
                </Link>

                <button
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
                  style={{
                    padding: '12px 20px',
                    borderRadius: '12px',
                    backgroundColor: 'var(--bg-subtle)',
                    border: '1px solid var(--border-strong)',
                    color: 'var(--text-secondary)',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: 'pointer',
                  }}
                >
                  Apply again
                </button>
              </div>
            </div>
          ) : (
            /* Clean, Catchy, Responsive Form Card */
            <div style={{
              backgroundColor: 'var(--bg-card)',
              borderRadius: '24px',
              padding: '32px 24px',
              boxShadow: '0 20px 45px -10px rgba(234, 88, 12, 0.12), 0 0 0 1px #f5f5f4',
              boxSizing: 'border-box',
              width: '100%',
            }}>
              {/* Header inside Card */}
              <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: 'var(--bg-soft)',
                  border: '1px solid var(--border-light)',
                  color: 'var(--brand-text)',
                  padding: '5px 14px',
                  borderRadius: '9999px',
                  fontSize: '12px',
                  fontWeight: 800,
                  marginBottom: '12px',
                }}>
                  <Sparkles size={13} color="#ea580c" />
                  AICTE • MSME • ISO 9001:2015 verified
                </div>

                <h1 style={{
                  fontSize: 'clamp(22px, 5.5vw, 30px)',
                  fontWeight: 900,
                  color: 'var(--text-main)',
                  lineHeight: 1.25,
                  letterSpacing: '-0.02em',
                  marginBottom: '8px',
                  wordBreak: 'break-word',
                }}>
                  Apply for a verified internship
                </h1>

                <p style={{
                  fontSize: '14px',
                  color: 'var(--text-muted)',
                  lineHeight: 1.5,
                  maxWidth: '540px',
                  margin: '0 auto 16px',
                }}>
                  Build real-world capstone projects with live mentor guidance, and earn a verifiable AICTE-compliant, ISO 9001:2015 certified credential.
                </p>

                {/* Trust Badges Strip */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    backgroundColor: 'var(--bg-soft)',
                    border: '1px solid var(--border-light)',
                    color: 'var(--text-secondary)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: '8px',
                  }}>
                    <Award size={13} color="#ea580c" /> AICTE compliant
                  </span>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    backgroundColor: 'var(--bg-soft)',
                    border: '1px solid var(--border-light)',
                    color: 'var(--text-secondary)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: '8px',
                  }}>
                    <CheckCircle size={13} color="#059669" /> MSME registered
                  </span>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    backgroundColor: 'var(--bg-soft)',
                    border: '1px solid var(--border-light)',
                    color: 'var(--text-secondary)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: '8px',
                  }}>
                    <ShieldCheck size={13} color="#d97706" /> ISO 9001:2015
                  </span>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    backgroundColor: 'var(--bg-soft)',
                    border: '1px solid var(--border-light)',
                    color: 'var(--text-secondary)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: '8px',
                  }}>
                    <Sparkles size={13} color="#7c3aed" /> Capstone project
                  </span>
                </div>
              </div>

              {/* Error Alert */}
              {error && (
                <div style={{
                  backgroundColor: 'var(--error-light)',
                  border: '1px solid var(--error-border)',
                  color: 'var(--error-text)',
                  padding: '12px 16px',
                  borderRadius: '12px',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  marginBottom: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}>
                  <HelpCircle size={16} />
                  {error}
                </div>
              )}

              {/* Form Grid */}
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

                {/* 1. Full Name & Email (2 Cols on Desktop, 1 Col on Mobile) */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '14px',
                  width: '100%',
                }}>
                  {/* Full Name */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      Full name <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <User size={16} color="var(--text-light)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="e.g. Rahul Sharma"
                        required
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid var(--border-strong)',
                          fontSize: '14px',
                          color: 'var(--text-main)',
                          backgroundColor: 'var(--bg-soft)',
                          boxSizing: 'border-box',
                          outline: 'none',
                          transition: 'all 0.2s',
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = 'var(--bg-card)'; }}
                        onBlur={(e) => { e.target.style.borderColor = 'var(--border-strong)'; e.target.style.backgroundColor = 'var(--bg-soft)'; }}
                      />
                    </div>
                  </div>

                  {/* Email Address (Optional) */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      Email <span style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 500 }}>(optional)</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Mail size={16} color="var(--text-light)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="rahul@example.com"
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid var(--border-strong)',
                          fontSize: '14px',
                          color: 'var(--text-main)',
                          backgroundColor: 'var(--bg-soft)',
                          boxSizing: 'border-box',
                          outline: 'none',
                          transition: 'all 0.2s',
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = 'var(--bg-card)'; }}
                        onBlur={(e) => { e.target.style.borderColor = 'var(--border-strong)'; e.target.style.backgroundColor = 'var(--bg-soft)'; }}
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Phone & College Name */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '14px',
                  width: '100%',
                }}>
                  {/* Phone */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      Mobile or WhatsApp number <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <div style={{
                        position: 'absolute',
                        left: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        color: 'var(--text-secondary)',
                        fontSize: '13px',
                        fontWeight: 700,
                        pointerEvents: 'none',
                      }}>
                        <Phone size={14} color="var(--text-light)" />
                        <span>+91</span>
                      </div>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="98765 43210"
                        maxLength={10}
                        required
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 64px',
                          borderRadius: '12px',
                          border: '1.5px solid var(--border-strong)',
                          fontSize: '14px',
                          color: 'var(--text-main)',
                          backgroundColor: 'var(--bg-soft)',
                          boxSizing: 'border-box',
                          outline: 'none',
                          transition: 'all 0.2s',
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = 'var(--bg-card)'; }}
                        onBlur={(e) => { e.target.style.borderColor = 'var(--border-strong)'; e.target.style.backgroundColor = 'var(--bg-soft)'; }}
                      />
                    </div>
                  </div>

                  {/* College Name */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      College or university <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Building2 size={16} color="var(--text-light)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <input
                        type="text"
                        name="collegeName"
                        value={formData.collegeName}
                        onChange={handleChange}
                        placeholder="e.g. Delhi Technological University"
                        required
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid var(--border-strong)',
                          fontSize: '14px',
                          color: 'var(--text-main)',
                          backgroundColor: 'var(--bg-soft)',
                          boxSizing: 'border-box',
                          outline: 'none',
                          transition: 'all 0.2s',
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = 'var(--bg-card)'; }}
                        onBlur={(e) => { e.target.style.borderColor = 'var(--border-strong)'; e.target.style.backgroundColor = 'var(--bg-soft)'; }}
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Education & Branch / Specialization */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '14px',
                  width: '100%',
                }}>
                  {/* Education */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      Qualification <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <GraduationCap size={16} color="var(--text-light)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <select
                        name="education"
                        value={formData.education}
                        onChange={handleChange}
                        required
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid var(--border-strong)',
                          fontSize: '14px',
                          color: formData.education ? 'var(--text-main)' : 'var(--text-light)',
                          backgroundColor: 'var(--bg-soft)',
                          boxSizing: 'border-box',
                          outline: 'none',
                          cursor: 'pointer',
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = 'var(--bg-card)'; }}
                        onBlur={(e) => { e.target.style.borderColor = 'var(--border-strong)'; e.target.style.backgroundColor = 'var(--bg-soft)'; }}
                      >
                        <option value="">Select qualification</option>
                        {EDUCATION_OPTIONS.map((opt) => (
                          <option key={opt} value={opt} style={{ color: 'var(--text-main)' }}>{opt}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Branch / Specialization */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      Branch or specialization <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Compass size={16} color="var(--text-light)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <input
                        type="text"
                        name="branch"
                        value={formData.branch}
                        onChange={handleChange}
                        placeholder="e.g. Computer Science, AI, ECE"
                        required
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid var(--border-strong)',
                          fontSize: '14px',
                          color: 'var(--text-main)',
                          backgroundColor: 'var(--bg-soft)',
                          boxSizing: 'border-box',
                          outline: 'none',
                          transition: 'all 0.2s',
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = 'var(--bg-card)'; }}
                        onBlur={(e) => { e.target.style.borderColor = 'var(--border-strong)'; e.target.style.backgroundColor = 'var(--bg-soft)'; }}
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Current Year & Preferred Internship Domain */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '14px',
                  width: '100%',
                }}>
                  {/* Current Year */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      Current year or status <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Calendar size={16} color="var(--text-light)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <select
                        name="year"
                        value={formData.year}
                        onChange={handleChange}
                        required
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid var(--border-strong)',
                          fontSize: '14px',
                          color: formData.year ? 'var(--text-main)' : 'var(--text-light)',
                          backgroundColor: 'var(--bg-soft)',
                          boxSizing: 'border-box',
                          outline: 'none',
                          cursor: 'pointer',
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = 'var(--bg-card)'; }}
                        onBlur={(e) => { e.target.style.borderColor = 'var(--border-strong)'; e.target.style.backgroundColor = 'var(--bg-soft)'; }}
                      >
                        <option value="">Select year</option>
                        {CURRENT_YEAR_OPTIONS.map((yr) => (
                          <option key={yr} value={yr} style={{ color: 'var(--text-main)' }}>{yr}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Preferred Internship Domain (Dynamically loaded & Managed) */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      Internship domain <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Sparkles size={16} color="var(--text-light)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <select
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
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid var(--border-strong)',
                          fontSize: '14px',
                          color: formData.preferredDomain ? 'var(--text-main)' : 'var(--text-light)',
                          backgroundColor: 'var(--bg-soft)',
                          boxSizing: 'border-box',
                          outline: 'none',
                          cursor: domainsLoading ? 'wait' : 'pointer',
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = 'var(--bg-card)'; }}
                        onBlur={(e) => { e.target.style.borderColor = 'var(--border-strong)'; e.target.style.backgroundColor = 'var(--bg-soft)'; }}
                      >
                        <option value="">
                          {domainsLoading ? 'Loading domains…' : 'Select a domain'}
                        </option>
                        {domains
                          .filter((dom) => !dom.name.toLowerCase().startsWith('other'))
                          .map((dom) => (
                            <option key={dom.id || dom.name} value={dom.name} style={{ color: 'var(--text-main)' }}>
                              {dom.name}
                            </option>
                          ))}
                        <option value="Other" style={{ color: '#ea580c', fontWeight: 700 }}>
                          Other (type your own)
                        </option>
                      </select>
                    </div>

                    {/* Custom Domain Input when "Other" is selected */}
                    {formData.preferredDomain === 'Other' && (
                      <div style={{ marginTop: '10px' }}>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#ea580c', marginBottom: '6px' }}>
                          Your domain <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <div style={{ position: 'relative' }}>
                          <Compass size={16} color="#ea580c" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                          <input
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
                            style={{
                              width: '100%',
                              padding: '12px 14px 12px 40px',
                              borderRadius: '12px',
                              border: '1.5px solid #f97316',
                              fontSize: '14px',
                              color: 'var(--text-main)',
                              backgroundColor: 'var(--bg-soft)',
                              boxSizing: 'border-box',
                              outline: 'none',
                              transition: 'all 0.2s',
                            }}
                            onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = 'var(--bg-card)'; }}
                            onBlur={(e) => { e.target.style.borderColor = '#f97316'; e.target.style.backgroundColor = 'var(--bg-soft)'; }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    marginTop: '12px',
                    width: '100%',
                    padding: '14px 20px',
                    borderRadius: '14px',
                    backgroundColor: '#ea580c',
                    backgroundImage: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
                    color: '#ffffff',
                    fontSize: '15.5px',
                    fontWeight: 800,
                    border: 'none',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    boxShadow: '0 8px 20px -4px rgba(234, 88, 12, 0.4)',
                    transition: 'all 0.2s',
                    opacity: loading ? 0.8 : 1,
                  }}
                >
                  {loading ? (
                    <>
                      <div style={{
                        width: '18px',
                        height: '18px',
                        border: '2.5px solid rgba(255, 255, 255, 0.4)',
                        borderTopColor: 'var(--bg-card)',
                        borderRadius: '50%',
                        animation: 'spin 0.8s linear infinite',
                      }} />
                      Submitting…
                    </>
                  ) : (
                    <>
                      Submit application
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>

                {/* Trust Footer Note */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '16px',
                  marginTop: '8px',
                  fontSize: '12px',
                  color: 'var(--text-muted)',
                  flexWrap: 'wrap',
                }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <ShieldCheck size={14} color="#059669" /> AICTE compliant &amp; MSME registered
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <Clock size={14} color="#ea580c" /> Reviewed within 24 hours
                  </span>
                </div>
              </form>
            </div>
          )}

        </div>
      </main>

      {/* Global Spin Keyframe */}
      <style jsx global>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
