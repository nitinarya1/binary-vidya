'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCrm } from '../../../context/CrmContext';
import { CrmSidebar } from '../../../components/crm/CrmSidebar';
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
  Globe,
  ExternalLink,
  ListOrdered,
} from 'lucide-react';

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
    return (
      <div style={{
        minHeight: '100vh',
        background: '#f1f6fe',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Plus Jakarta Sans', sans-serif"
      }}>
        <div style={{ color: '#2563eb', fontWeight: 600 }}>Loading CRM Session...</div>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      backgroundColor: '#f1f6fe',
      color: '#0f172a',
      fontFamily: "'Plus Jakarta Sans', 'Outfit', -apple-system, sans-serif",
      overflowX: 'hidden',
      maxWidth: '100vw',
      width: '100%',
    }}>
      <CrmSidebar />

      <main style={{
        flex: 1,
        padding: '24px 20px 84px',
        overflowY: 'auto',
        minWidth: 0,
        boxSizing: 'border-box',
        width: '100%',
      }}>
        {/* Top Header Bar */}
        <div style={{
          maxWidth: '760px',
          margin: '0 auto 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}>
          <div>
            <h1 style={{
              fontSize: 'clamp(20px, 4vw, 26px)',
              fontWeight: 900,
              color: '#0f172a',
              margin: '0 0 4px',
              letterSpacing: '-0.02em'
            }}>
              Generate Student Lead
            </h1>
            <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>
              Accredited lead entry synchronized with counseling registry &amp; calling queue
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <Link
              href="/sales/leads"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '10px',
                backgroundColor: '#ffffff',
                border: '1px solid #cbd5e1',
                color: '#334155',
                fontSize: '12.5px',
                fontWeight: 700,
                textDecoration: 'none',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                transition: 'all 0.15s ease',
              }}
            >
              <ListOrdered size={14} color="#2563eb" />
              <span>Calling Queue</span>
            </Link>

            <a
              href="/get-counselling"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '10px',
                backgroundColor: '#eff6ff',
                border: '1px solid #bfdbfe',
                color: '#2563eb',
                fontSize: '12.5px',
                fontWeight: 700,
                textDecoration: 'none',
                boxShadow: '0 1px 4px rgba(37, 99, 235, 0.08)',
                transition: 'all 0.15s ease',
              }}
            >
              <Globe size={14} color="#2563eb" />
              <span>Public Form</span>
              <ExternalLink size={12} color="#60a5fa" />
            </a>
          </div>
        </div>

        {/* Content Container */}
        <div style={{
          width: '100%',
          maxWidth: '760px',
          margin: '0 auto',
          boxSizing: 'border-box',
        }}>
          {submitted && lastLead ? (
            /* Catchy Success State */
            <div style={{
              backgroundColor: '#ffffff',
              borderRadius: '24px',
              padding: '40px 24px',
              textAlign: 'center',
              boxShadow: '0 20px 45px -10px rgba(37, 99, 235, 0.12), 0 0 0 1px #dbeafe',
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
                fontSize: '24px',
                fontWeight: 900,
                color: '#0f172a',
                marginBottom: '10px',
                letterSpacing: '-0.02em',
              }}>
                Lead Added to Calling Queue!
              </h2>

              <p style={{
                fontSize: '14.5px',
                color: '#475569',
                lineHeight: 1.6,
                maxWidth: '520px',
                margin: '0 auto 24px',
              }}>
                Student <strong>{lastLead.name}</strong> has been registered with the <strong>{lastLead.domain}</strong> internship track and is now live in the calling leads queue.
              </p>

              <div style={{
                backgroundColor: '#f8fafc',
                borderRadius: '16px',
                padding: '18px 20px',
                border: '1px solid #e2e8f0',
                maxWidth: '480px',
                margin: '0 auto 28px',
                textAlign: 'left',
                fontSize: '13px',
                color: '#334155',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}>
                <div><strong>📱 Contact:</strong> +91 {lastLead.phone}</div>
                {lastLead.email && <div><strong>📧 Email:</strong> {lastLead.email}</div>}
                <div><strong>🎓 Qualification:</strong> {lastLead.education} ({lastLead.branch})</div>
                <div><strong>🏛️ College:</strong> {lastLead.collegeName}</div>
                <div><strong>📅 Year / Status:</strong> {lastLead.year}</div>
                <div><strong>🎯 Internship Domain:</strong> {lastLead.domain}</div>
                <div><strong>📜 Certifications:</strong> AICTE Compliant • MSME Registered • ISO 9001:2015</div>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link
                  href="/sales/leads"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '12px 24px',
                    borderRadius: '12px',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '14px',
                    textDecoration: 'none',
                    boxShadow: '0 4px 14px rgba(37, 99, 235, 0.3)',
                  }}
                >
                  Open Calling Leads Queue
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
                    setCustomDomain('');
                    setLastLead(null);
                  }}
                  style={{
                    padding: '12px 20px',
                    borderRadius: '12px',
                    backgroundColor: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    color: '#334155',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: 'pointer',
                  }}
                >
                  Generate Another Lead
                </button>
              </div>
            </div>
          ) : (
            /* Clean, Catchy, Responsive Form Card - Exactly Matching Counselling */
            <div style={{
              backgroundColor: '#ffffff',
              borderRadius: '24px',
              padding: '32px 24px',
              boxShadow: '0 20px 45px -10px rgba(37, 99, 235, 0.12), 0 0 0 1px #dbeafe',
              boxSizing: 'border-box',
              width: '100%',
              position: 'relative',
              overflow: 'hidden',
            }}>
              {/* Top Accent Gradient Line */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '4px',
                background: 'linear-gradient(90deg, #2563eb 0%, #0284c7 50%, #38bdf8 100%)',
              }} />

              {/* Header inside Card */}
              <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  color: '#1d4ed8',
                  padding: '5px 14px',
                  borderRadius: '9999px',
                  fontSize: '12px',
                  fontWeight: 800,
                  marginBottom: '12px',
                }}>
                  <Sparkles size={13} color="#2563eb" />
                  AICTE • MSME • ISO 9001:2015 Verified Lead Creation
                </div>

                <h2 style={{
                  fontSize: 'clamp(22px, 5vw, 28px)',
                  fontWeight: 900,
                  color: '#0f172a',
                  lineHeight: 1.25,
                  letterSpacing: '-0.02em',
                  marginBottom: '8px',
                  wordBreak: 'break-word',
                }}>
                  Student Internship &amp; Training Application
                </h2>

                <p style={{
                  fontSize: '14px',
                  color: '#64748b',
                  lineHeight: 1.5,
                  maxWidth: '540px',
                  margin: '0 auto 16px',
                }}>
                  Capture verified student academic profiles, contact details, and preferred internship track directly into the sales CRM.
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
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    color: '#334155',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: '8px',
                  }}>
                    <Award size={13} color="#2563eb" /> AICTE Compliant
                  </span>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    color: '#334155',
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
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    color: '#334155',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: '8px',
                  }}>
                    <ShieldCheck size={13} color="#0284c7" /> ISO 9001:2015
                  </span>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    color: '#334155',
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
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      Full Name <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <User size={16} color="#94a3b8" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="e.g. Rahul Sharma"
                        required
                        className="counsel-input"
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid #cbd5e1',
                          fontSize: '14px',
                          color: '#0f172a',
                          backgroundColor: '#f8fafc',
                          boxSizing: 'border-box',
                          outline: 'none',
                          transition: 'all 0.2s',
                        }}
                      />
                    </div>
                  </div>

                  {/* Email Address (Optional) */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      Email Address <span style={{ color: '#64748b', fontSize: '11px', fontWeight: 500 }}>(Optional)</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Mail size={16} color="#94a3b8" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="rahul@example.com (optional)"
                        className="counsel-input"
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid #cbd5e1',
                          fontSize: '14px',
                          color: '#0f172a',
                          backgroundColor: '#f8fafc',
                          boxSizing: 'border-box',
                          outline: 'none',
                          transition: 'all 0.2s',
                        }}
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
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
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
                        color: '#475569',
                        fontSize: '13px',
                        fontWeight: 700,
                        pointerEvents: 'none',
                      }}>
                        <Phone size={14} color="#94a3b8" />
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
                        className="counsel-input"
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 64px',
                          borderRadius: '12px',
                          border: '1.5px solid #cbd5e1',
                          fontSize: '14px',
                          color: '#0f172a',
                          backgroundColor: '#f8fafc',
                          boxSizing: 'border-box',
                          outline: 'none',
                          transition: 'all 0.2s',
                        }}
                      />
                    </div>
                  </div>

                  {/* College Name */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      College / University Name <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Building2 size={16} color="#94a3b8" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <input
                        type="text"
                        name="collegeName"
                        value={formData.collegeName}
                        onChange={handleChange}
                        placeholder="e.g. Delhi Technological University"
                        required
                        className="counsel-input"
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid #cbd5e1',
                          fontSize: '14px',
                          color: '#0f172a',
                          backgroundColor: '#f8fafc',
                          boxSizing: 'border-box',
                          outline: 'none',
                          transition: 'all 0.2s',
                        }}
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
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      Education Qualification <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <GraduationCap size={16} color="#94a3b8" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <select
                        name="education"
                        value={formData.education}
                        onChange={handleChange}
                        required
                        className="counsel-input"
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid #cbd5e1',
                          fontSize: '14px',
                          color: formData.education ? '#0f172a' : '#94a3b8',
                          backgroundColor: '#f8fafc',
                          boxSizing: 'border-box',
                          outline: 'none',
                          cursor: 'pointer',
                        }}
                      >
                        <option value="">Select Education...</option>
                        {EDUCATION_OPTIONS.map((opt) => (
                          <option key={opt} value={opt} style={{ color: '#0f172a' }}>{opt}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Branch / Specialization */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      Branch / Specialization <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Compass size={16} color="#94a3b8" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <input
                        type="text"
                        name="branch"
                        value={formData.branch}
                        onChange={handleChange}
                        placeholder="e.g. Computer Science, AI, ECE..."
                        required
                        className="counsel-input"
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid #cbd5e1',
                          fontSize: '14px',
                          color: '#0f172a',
                          backgroundColor: '#f8fafc',
                          boxSizing: 'border-box',
                          outline: 'none',
                          transition: 'all 0.2s',
                        }}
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
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      Current Year / Status <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Calendar size={16} color="#94a3b8" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                      <select
                        name="year"
                        value={formData.year}
                        onChange={handleChange}
                        required
                        className="counsel-input"
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid #cbd5e1',
                          fontSize: '14px',
                          color: formData.year ? '#0f172a' : '#94a3b8',
                          backgroundColor: '#f8fafc',
                          boxSizing: 'border-box',
                          outline: 'none',
                          cursor: 'pointer',
                        }}
                      >
                        <option value="">Select Year...</option>
                        {CURRENT_YEAR_OPTIONS.map((yr) => (
                          <option key={yr} value={yr} style={{ color: '#0f172a' }}>{yr}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Preferred Internship Domain (Dynamically loaded & Managed) */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      Preferred Internship Domain <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Sparkles size={16} color="#94a3b8" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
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
                        className="counsel-input"
                        style={{
                          width: '100%',
                          padding: '12px 14px 12px 40px',
                          borderRadius: '12px',
                          border: '1.5px solid #cbd5e1',
                          fontSize: '14px',
                          color: formData.preferredDomain ? '#0f172a' : '#94a3b8',
                          backgroundColor: '#f8fafc',
                          boxSizing: 'border-box',
                          outline: 'none',
                          cursor: domainsLoading ? 'wait' : 'pointer',
                        }}
                      >
                        <option value="">
                          {domainsLoading ? 'Loading verified domains...' : 'Select Internship Domain...'}
                        </option>
                        {domains
                          .filter((dom) => !dom.name.toLowerCase().startsWith('other'))
                          .map((dom) => (
                            <option key={dom.id || dom.name} value={dom.name} style={{ color: '#0f172a' }}>
                              {dom.name}
                            </option>
                          ))}
                        <option value="Other" style={{ color: '#2563eb', fontWeight: 700 }}>
                          Other / Write Domain...
                        </option>
                      </select>
                    </div>

                    {/* Custom Domain Input when "Other" is selected */}
                    {formData.preferredDomain === 'Other' && (
                      <div style={{ marginTop: '10px' }}>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#2563eb', marginBottom: '6px' }}>
                          Write / Specify Your Domain <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <div style={{ position: 'relative' }}>
                          <Compass size={16} color="#2563eb" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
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
                              border: '1.5px solid #3b82f6',
                              fontSize: '14px',
                              color: '#0f172a',
                              backgroundColor: '#eff6ff',
                              boxSizing: 'border-box',
                              outline: 'none',
                              transition: 'all 0.2s',
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    marginTop: '12px',
                    width: '100%',
                    padding: '14px 20px',
                    borderRadius: '14px',
                    backgroundColor: '#2563eb',
                    backgroundImage: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                    color: '#ffffff',
                    fontSize: '15.5px',
                    fontWeight: 800,
                    border: 'none',
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    boxShadow: '0 8px 20px -4px rgba(37, 99, 235, 0.4)',
                    transition: 'all 0.2s',
                    opacity: submitting ? 0.8 : 1,
                  }}
                >
                  {submitting ? (
                    <>
                      <div style={{
                        width: '18px',
                        height: '18px',
                        border: '2.5px solid rgba(255, 255, 255, 0.4)',
                        borderTopColor: '#ffffff',
                        borderRadius: '50%',
                        animation: 'crmSpin 0.8s linear infinite',
                      }} />
                      Registering Lead to CRM Queue...
                    </>
                  ) : (
                    <>
                      Add Lead to Calling Queue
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
                  color: '#64748b',
                  flexWrap: 'wrap',
                }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <ShieldCheck size={14} color="#059669" /> Direct Calling Queue Dispatch
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <Clock size={14} color="#2563eb" /> AICTE &amp; MSME Verified Curriculum
                  </span>
                </div>
              </form>
            </div>
          )}
        </div>
      </main>

      <style>{`
        .counsel-input:focus {
          border-color: #2563eb !important;
          background-color: #ffffff !important;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15) !important;
        }
        @keyframes crmSpin {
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
