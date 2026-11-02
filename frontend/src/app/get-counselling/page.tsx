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
      setError('Please enter your full name.');
      return;
    }

    const cleanPhone = formData.phone.trim().replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      setError('Please provide a valid 10-digit mobile number.');
      return;
    }

    const trimmedEmail = formData.email.trim();
    if (trimmedEmail && (!trimmedEmail.includes('@') || !trimmedEmail.includes('.'))) {
      setError('Please provide a valid email address or leave it empty.');
      return;
    }

    if (!formData.collegeName.trim()) {
      setError('Please enter your college name or university.');
      return;
    }

    if (!formData.education) {
      setError('Please select your education qualification.');
      return;
    }

    if (!formData.branch.trim()) {
      setError('Please enter your branch or specialization.');
      return;
    }

    if (!formData.year) {
      setError('Please select your current year of study / status.');
      return;
    }

    if (!formData.preferredDomain) {
      setError('Please select your preferred internship domain.');
      return;
    }

    const finalDomain =
      formData.preferredDomain === 'Other'
        ? customDomain.trim()
        : formData.preferredDomain;

    if (formData.preferredDomain === 'Other' && !finalDomain) {
      setError('Please specify your domain in the text box provided.');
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
        setError(data.message || 'Submission failed. Please try again.');
      }
    } catch {
      setError('Network connection error. Please try again in a moment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#fff8f1',
      color: '#1c1917',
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
              backgroundColor: '#ffffff',
              borderRadius: '24px',
              padding: '40px 24px',
              textAlign: 'center',
              boxShadow: '0 20px 45px -10px rgba(234, 88, 12, 0.12), 0 0 0 1px #ffedd5',
              animation: 'fadeIn 0.3s ease-out',
            }}>
              <div style={{
                width: '72px',
                height: '72px',
                borderRadius: '50%',
                backgroundColor: '#ecfdf5',
                border: '2px solid #a7f3d0',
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
                color: '#1c1917',
                marginBottom: '10px',
                letterSpacing: '-0.02em',
              }}>
                Internship Application Submitted!
              </h2>

              <p style={{
                fontSize: '15px',
                color: '#57534e',
                lineHeight: 1.6,
                maxWidth: '520px',
                margin: '0 auto 24px',
              }}>
                Hi <strong>{formData.name}</strong>, your application for the <strong>{formData.preferredDomain === 'Other' ? customDomain : formData.preferredDomain}</strong> AICTE, MSME &amp; ISO 9001:2015 verified internship has been registered. Our program coordinator will review your profile and connect via Call/WhatsApp within <strong>24 hours</strong>.
              </p>

              <div style={{
                backgroundColor: '#fafaf9',
                borderRadius: '16px',
                padding: '16px 20px',
                border: '1px solid #e7e5e4',
                maxWidth: '460px',
                margin: '0 auto 28px',
                textAlign: 'left',
                fontSize: '13px',
                color: '#44403c',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}>
                <div><strong>📱 Contact:</strong> +91 {formData.phone}</div>
                {formData.email.trim() && <div><strong>📧 Email:</strong> {formData.email.trim()}</div>}
                <div><strong>🎓 Qualification:</strong> {formData.education} ({formData.branch})</div>
                <div><strong>🏛️ College:</strong> {formData.collegeName}</div>
                <div><strong>🎯 Internship Domain:</strong> {formData.preferredDomain === 'Other' ? customDomain : formData.preferredDomain}</div>
                <div><strong>📜 Certifications:</strong> AICTE Compliant • MSME Registered • ISO 9001:2015</div>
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
                  Explore All Programs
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
                    backgroundColor: '#f5f5f4',
                    border: '1px solid #d6d3d1',
                    color: '#44403c',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: 'pointer',
                  }}
                >
                  Submit Another Application
                </button>
              </div>
            </div>
          ) : (
            /* Clean, Catchy, Responsive Form Card */
            <div style={{
              backgroundColor: '#ffffff',
              borderRadius: '24px',
              padding: '32px 24px',
              boxShadow: '0 20px 45px -10px rgba(234, 88, 12, 0.12), 0 0 0 1px #ffedd5',
              boxSizing: 'border-box',
              width: '100%',
            }}>
              {/* Header inside Card */}
              <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#fff7ed',
                  border: '1px solid #fed7aa',
                  color: '#c2410c',
                  padding: '5px 14px',
                  borderRadius: '9999px',
                  fontSize: '12px',
                  fontWeight: 800,
                  marginBottom: '12px',
                }}>
                  <Sparkles size={13} color="#ea580c" />
                  AICTE • MSME • ISO 9001:2015 Verified Internship
                </div>

                <h1 style={{
                  fontSize: 'clamp(22px, 5.5vw, 30px)',
                  fontWeight: 900,
                  color: '#1c1917',
                  lineHeight: 1.25,
                  letterSpacing: '-0.02em',
                  marginBottom: '8px',
                  wordBreak: 'break-word',
                }}>
                  Apply for Verified Internship Program
                </h1>

                <p style={{
                  fontSize: '14px',
                  color: '#78716c',
                  lineHeight: 1.5,
                  maxWidth: '540px',
                  margin: '0 auto 16px',
                }}>
                  Work on real-world industrial capstone projects, gain live mentor guidance, and earn globally verifiable AICTE-compliant &amp; ISO 9001:2015 certified credentials.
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
                    backgroundColor: '#fafaf9',
                    border: '1px solid #e7e5e4',
                    color: '#44403c',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: '8px',
                  }}>
                    <Award size={13} color="#ea580c" /> AICTE Compliant
                  </span>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    backgroundColor: '#fafaf9',
                    border: '1px solid #e7e5e4',
                    color: '#44403c',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: '8px',
                  }}>
                    <CheckCircle size={13} color="#059669" /> MSME Registered
                  </span>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    backgroundColor: '#fafaf9',
                    border: '1px solid #e7e5e4',
                    color: '#44403c',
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
                    backgroundColor: '#fafaf9',
                    border: '1px solid #e7e5e4',
                    color: '#44403c',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: '8px',
                  }}>
                    <Sparkles size={13} color="#7c3aed" /> Capstone Project
                  </span>
                </div>
              </div>

              {/* Error Alert */}
              {error && (
                <div style={{
                  backgroundColor: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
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
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#44403c', marginBottom: '6px' }}>
                      Full Name <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <User size={16} color="#a8a29e" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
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
                          border: '1.5px solid #d6d3d1',
                          fontSize: '14px',
                          color: '#1c1917',
                          backgroundColor: '#fafaf9',
                          boxSizing: 'border-box',
                          outline: 'none',
                          transition: 'all 0.2s',
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = '#ffffff'; }}
                        onBlur={(e) => { e.target.style.borderColor = '#d6d3d1'; e.target.style.backgroundColor = '#fafaf9'; }}
                      />
                    </div>
                  </div>

                  {/* Email Address (Optional) */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#44403c', marginBottom: '6px' }}>
                      Email Address <span style={{ color: '#78716c', fontSize: '11px', fontWeight: 500 }}>(Optional)</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Mail size={16} color="#a8a29e" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="rahul@example.com (optional)"
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid #d6d3d1',
                          fontSize: '14px',
                          color: '#1c1917',
                          backgroundColor: '#fafaf9',
                          boxSizing: 'border-box',
                          outline: 'none',
                          transition: 'all 0.2s',
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = '#ffffff'; }}
                        onBlur={(e) => { e.target.style.borderColor = '#d6d3d1'; e.target.style.backgroundColor = '#fafaf9'; }}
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
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#44403c', marginBottom: '6px' }}>
                      Mobile / WhatsApp Number <span style={{ color: '#ef4444' }}>*</span>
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
                        color: '#57534e',
                        fontSize: '13px',
                        fontWeight: 700,
                        pointerEvents: 'none',
                      }}>
                        <Phone size={14} color="#a8a29e" />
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
                          border: '1.5px solid #d6d3d1',
                          fontSize: '14px',
                          color: '#1c1917',
                          backgroundColor: '#fafaf9',
                          boxSizing: 'border-box',
                          outline: 'none',
                          transition: 'all 0.2s',
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = '#ffffff'; }}
                        onBlur={(e) => { e.target.style.borderColor = '#d6d3d1'; e.target.style.backgroundColor = '#fafaf9'; }}
                      />
                    </div>
                  </div>

                  {/* College Name */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#44403c', marginBottom: '6px' }}>
                      College / University Name <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Building2 size={16} color="#a8a29e" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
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
                          border: '1.5px solid #d6d3d1',
                          fontSize: '14px',
                          color: '#1c1917',
                          backgroundColor: '#fafaf9',
                          boxSizing: 'border-box',
                          outline: 'none',
                          transition: 'all 0.2s',
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = '#ffffff'; }}
                        onBlur={(e) => { e.target.style.borderColor = '#d6d3d1'; e.target.style.backgroundColor = '#fafaf9'; }}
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
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#44403c', marginBottom: '6px' }}>
                      Education Qualification <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <GraduationCap size={16} color="#a8a29e" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <select
                        name="education"
                        value={formData.education}
                        onChange={handleChange}
                        required
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid #d6d3d1',
                          fontSize: '14px',
                          color: formData.education ? '#1c1917' : '#a8a29e',
                          backgroundColor: '#fafaf9',
                          boxSizing: 'border-box',
                          outline: 'none',
                          cursor: 'pointer',
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = '#ffffff'; }}
                        onBlur={(e) => { e.target.style.borderColor = '#d6d3d1'; e.target.style.backgroundColor = '#fafaf9'; }}
                      >
                        <option value="">Select Education...</option>
                        {EDUCATION_OPTIONS.map((opt) => (
                          <option key={opt} value={opt} style={{ color: '#1c1917' }}>{opt}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Branch / Specialization */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#44403c', marginBottom: '6px' }}>
                      Branch / Specialization <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Compass size={16} color="#a8a29e" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <input
                        type="text"
                        name="branch"
                        value={formData.branch}
                        onChange={handleChange}
                        placeholder="e.g. Computer Science, AI, ECE..."
                        required
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid #d6d3d1',
                          fontSize: '14px',
                          color: '#1c1917',
                          backgroundColor: '#fafaf9',
                          boxSizing: 'border-box',
                          outline: 'none',
                          transition: 'all 0.2s',
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = '#ffffff'; }}
                        onBlur={(e) => { e.target.style.borderColor = '#d6d3d1'; e.target.style.backgroundColor = '#fafaf9'; }}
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
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#44403c', marginBottom: '6px' }}>
                      Current Year / Status <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Calendar size={16} color="#a8a29e" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <select
                        name="year"
                        value={formData.year}
                        onChange={handleChange}
                        required
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid #d6d3d1',
                          fontSize: '14px',
                          color: formData.year ? '#1c1917' : '#a8a29e',
                          backgroundColor: '#fafaf9',
                          boxSizing: 'border-box',
                          outline: 'none',
                          cursor: 'pointer',
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = '#ffffff'; }}
                        onBlur={(e) => { e.target.style.borderColor = '#d6d3d1'; e.target.style.backgroundColor = '#fafaf9'; }}
                      >
                        <option value="">Select Year...</option>
                        {CURRENT_YEAR_OPTIONS.map((yr) => (
                          <option key={yr} value={yr} style={{ color: '#1c1917' }}>{yr}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Preferred Internship Domain (Dynamically loaded & Managed) */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#44403c', marginBottom: '6px' }}>
                      Preferred Internship Domain <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Sparkles size={16} color="#a8a29e" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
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
                          border: '1.5px solid #d6d3d1',
                          fontSize: '14px',
                          color: formData.preferredDomain ? '#1c1917' : '#a8a29e',
                          backgroundColor: '#fafaf9',
                          boxSizing: 'border-box',
                          outline: 'none',
                          cursor: domainsLoading ? 'wait' : 'pointer',
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = '#ffffff'; }}
                        onBlur={(e) => { e.target.style.borderColor = '#d6d3d1'; e.target.style.backgroundColor = '#fafaf9'; }}
                      >
                        <option value="">
                          {domainsLoading ? 'Loading verified domains...' : 'Select Internship Domain...'}
                        </option>
                        {domains
                          .filter((dom) => !dom.name.toLowerCase().startsWith('other'))
                          .map((dom) => (
                            <option key={dom.id || dom.name} value={dom.name} style={{ color: '#1c1917' }}>
                              {dom.name}
                            </option>
                          ))}
                        <option value="Other" style={{ color: '#ea580c', fontWeight: 700 }}>
                          Other / Write Domain...
                        </option>
                      </select>
                    </div>

                    {/* Custom Domain Input when "Other" is selected */}
                    {formData.preferredDomain === 'Other' && (
                      <div style={{ marginTop: '10px' }}>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#ea580c', marginBottom: '6px' }}>
                          Write / Specify Your Domain <span style={{ color: '#ef4444' }}>*</span>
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
                            placeholder="e.g. Embedded Systems, Blockchain, UI/UX, VLSI..."
                            required
                            autoFocus
                            style={{
                              width: '100%',
                              padding: '12px 14px 12px 40px',
                              borderRadius: '12px',
                              border: '1.5px solid #f97316',
                              fontSize: '14px',
                              color: '#1c1917',
                              backgroundColor: '#fff7ed',
                              boxSizing: 'border-box',
                              outline: 'none',
                              transition: 'all 0.2s',
                            }}
                            onFocus={(e) => { e.target.style.borderColor = '#ea580c'; e.target.style.backgroundColor = '#ffffff'; }}
                            onBlur={(e) => { e.target.style.borderColor = '#f97316'; e.target.style.backgroundColor = '#fff7ed'; }}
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
                        borderTopColor: '#ffffff',
                        borderRadius: '50%',
                        animation: 'spin 0.8s linear infinite',
                      }} />
                      Submitting Your Application...
                    </>
                  ) : (
                    <>
                      Apply for Verified Internship Now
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
                  color: '#78716c',
                  flexWrap: 'wrap',
                }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <ShieldCheck size={14} color="#059669" /> AICTE Compliant &amp; MSME Registered
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <Clock size={14} color="#ea580c" /> Application Review within 24 Hours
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
