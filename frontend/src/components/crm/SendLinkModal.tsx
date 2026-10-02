'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Link as LinkIcon,
  Copy,
  CheckCircle2,
  Tag,
  MessageCircle,
  ExternalLink,
  Sparkles,
  Award,
  BookOpen,
  Zap,
} from 'lucide-react';

interface SendLinkModalProps {
  lead: { _id: string; name: string; phone: string; email?: string } | null;
  onClose: () => void;
}

export interface SelectableItem {
  id: string;
  slug: string;
  title: string;
  price: number;
  type: 'training' | 'course';
  duration?: string;
  badge?: string;
}

// Comprehensive initial list ensuring 100% immediate availability even prior to network fetch
const DEFAULT_PROGRAMS: SelectableItem[] = [
  // 1. Training & Industrial Internships
  {
    id: 'frontend-developer-training-internship',
    slug: 'frontend-developer-training-internship',
    title: 'Frontend Developer Training & 2-Month Industrial Internship',
    price: 2400,
    type: 'training',
    duration: '2 Months (4 Wks Live + 8 Wks Internship)',
    badge: 'Popular',
  },
  {
    id: 'full-stack-web-development-internship',
    slug: 'full-stack-web-development-internship',
    title: 'Full Stack Web Engineering & 2-Month Industrial Internship',
    price: 3400,
    type: 'training',
    duration: '2 Months Hands-on Internship',
    badge: 'Flagship',
  },
  {
    id: 'python-ai-data-science-internship',
    slug: 'python-ai-data-science-internship',
    title: 'Python, AI & Data Science 2-Month Industrial Internship',
    price: 2800,
    type: 'training',
    duration: '2 Months Live + Capstone Project',
    badge: 'High Demand',
  },
  {
    id: 'cloud-devops-kubernetes-internship',
    slug: 'cloud-devops-kubernetes-internship',
    title: 'Cloud & DevOps Infrastructure 2-Month Industrial Internship',
    price: 3200,
    type: 'training',
    duration: '2 Months AWS/Docker/K8s Lab',
    badge: 'Industry Standard',
  },
  {
    id: 'cybersecurity-ethical-hacking-internship',
    slug: 'cybersecurity-ethical-hacking-internship',
    title: 'Cybersecurity & Ethical Defense 2-Month Industrial Internship',
    price: 2999,
    type: 'training',
    duration: '2 Months Red/Blue Team Labs',
    badge: 'Certified',
  },
  {
    id: 'mobile-app-react-native-internship',
    slug: 'mobile-app-react-native-internship',
    title: 'Mobile App Engineering (React Native) 2-Month Internship',
    price: 2800,
    type: 'training',
    duration: '2 Months Android & iOS Delivery',
  },

  // 2. Certified Masterclasses & Courses
  {
    id: 'full-stack-mern-nextjs-15-mastery',
    slug: 'full-stack-mern-nextjs-15-mastery',
    title: 'Full Stack MERN & Next.js 15 Mastery',
    price: 4999,
    type: 'course',
    duration: '14 Weeks Masterclass',
    badge: 'Best Seller',
  },
  {
    id: 'cloud-devops-docker-kubernetes-engineering',
    slug: 'cloud-devops-docker-kubernetes-engineering',
    title: 'Cloud DevOps, Docker & Kubernetes Engineering',
    price: 3999,
    type: 'course',
    duration: '10 Weeks Masterclass',
  },
  {
    id: 'generative-ai-llm-systems-engineering',
    slug: 'generative-ai-llm-systems-engineering',
    title: 'Generative AI & LLM Systems Engineering',
    price: 6499,
    type: 'course',
    duration: '12 Weeks Masterclass',
    badge: 'Trending',
  },
  {
    id: 'data-structures-algorithms-mastery',
    slug: 'data-structures-algorithms-mastery',
    title: 'Data Structures & Algorithms in Java / C++ (DSA)',
    price: 2999,
    type: 'course',
    duration: '8 Weeks Intensive',
  },
  {
    id: 'system-design-microservices-masterclass',
    slug: 'system-design-microservices-masterclass',
    title: 'System Design & Distributed Microservices Masterclass',
    price: 5499,
    type: 'course',
    duration: '10 Weeks Architecture Lab',
  },
  {
    id: 'advanced-react-19-typescript',
    slug: 'advanced-react-19-typescript',
    title: 'Advanced React 19, TypeScript & Microfrontends',
    price: 3499,
    type: 'course',
    duration: '6 Weeks Masterclass',
  },
];

export const SendLinkModal: React.FC<SendLinkModalProps> = ({ lead, onClose }) => {
  const [items, setItems] = useState<SelectableItem[]>(DEFAULT_PROGRAMS);
  const [filterType, setFilterType] = useState<'all' | 'training' | 'course'>('all');
  const [selectedSlug, setSelectedSlug] = useState('frontend-developer-training-internship');
  const [linkMode, setLinkMode] = useState<'direct' | 'checkout'>('direct');
  const [couponCode, setCouponCode] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [generatedUrl, setGeneratedUrl] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  // Dynamically load active courses and internship programs from live API
  useEffect(() => {
    let isMounted = true;

    async function loadCatalog() {
      try {
        const [trainingRes, coursesRes] = await Promise.allSettled([
          fetch('/api/training-internship').then((r) => r.json()),
          fetch('/api/courses').then((r) => r.json()),
        ]);

        const merged: SelectableItem[] = [];

        // 1. Process Training & Internships
        if (trainingRes.status === 'fulfilled' && trainingRes.value?.success && Array.isArray(trainingRes.value.programs)) {
          trainingRes.value.programs.forEach((p: any) => {
            merged.push({
              id: p.id || p._id || p.slug,
              slug: p.slug,
              title: p.title,
              price: p.pricing?.trainingPrice !== undefined ? Number(p.pricing.trainingPrice) : 2400,
              type: 'training',
              duration: p.rawDuration || p.duration?.total || '2 Months',
              badge: p.track || 'Internship',
            });
          });
        }

        // 2. Process Courses
        if (coursesRes.status === 'fulfilled' && coursesRes.value?.success && Array.isArray(coursesRes.value.courses)) {
          coursesRes.value.courses.forEach((c: any) => {
            // Avoid duplicate slugs
            if (!merged.some((m) => m.slug === c.slug)) {
              merged.push({
                id: c.id || c._id || c.slug,
                slug: c.slug,
                title: c.title,
                price: Number(c.price) || 4999,
                type: 'course',
                duration: c.duration || 'Certified Course',
                badge: c.category || 'Course',
              });
            }
          });
        }

        if (isMounted && merged.length > 0) {
          // Merge with defaults to ensure complete catalog
          const map = new Map<string, SelectableItem>();
          merged.forEach((item) => map.set(item.slug, item));
          DEFAULT_PROGRAMS.forEach((def) => {
            if (!map.has(def.slug)) map.set(def.slug, def);
          });
          setItems(Array.from(map.values()));
        }
      } catch (err) {
        console.warn('Could not load live catalog in SendLinkModal, using defaults:', err);
      }
    }

    loadCatalog();

    return () => {
      isMounted = false;
    };
  }, []);

  // Filter items by type
  const displayedItems = useMemo(() => {
    if (filterType === 'all') return items;
    return items.filter((i) => i.type === filterType);
  }, [items, filterType]);

  // Selected item details
  const selectedItem = useMemo(() => {
    return items.find((i) => i.slug === selectedSlug) || items[0];
  }, [items, selectedSlug]);

  if (!lead) return null;

  const handleGenerate = async () => {
    setLoading(true);
    setError('');
    setGeneratedUrl('');
    setWhatsappUrl('');

    try {
      const res = await fetch(`/api/crm/leads/${lead._id}/send-link`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          couponCode: couponCode.trim().toUpperCase() || undefined,
          courseSlug: selectedSlug,
          courseTitle: selectedItem?.title,
          itemType: selectedItem?.type,
          message,
        }),
      });
      const data = await res.json();
      if (data.success) {
        // Use direct payment url or standard checkout url based on selected link mode
        const targetUrl = linkMode === 'direct' && data.directPaymentUrl ? data.directPaymentUrl : data.checkoutUrl;
        setGeneratedUrl(targetUrl);
        setWhatsappUrl(data.whatsappUrl || '');
      } else {
        setError(data.message || 'Failed to generate link.');
      }
    } catch {
      setError('Network error while generating payment link.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!generatedUrl) return;
    await navigator.clipboard.writeText(generatedUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenWhatsApp = () => {
    if (whatsappUrl) {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    const cleanPhone = (lead.phone || '').replace(/\D/g, '').slice(-10);
    const cleanCoupon = couponCode.trim().toUpperCase();
    const waText = encodeURIComponent(
      `Hello ${lead.name || 'Student'},\n\nHere is your official Binary Vidya enrollment & payment link for *${selectedItem?.title || 'Program'}*:\n🔗 ${generatedUrl}${cleanCoupon ? `\n\n🎉 Use Coupon *${cleanCoupon}* for instant discount.` : ''}\n\nPlease complete your enrollment to confirm your batch & cohort seat!\n\nBest regards,\nBinary Vidya Team`
    );
    window.open(`https://wa.me/91${cleanPhone}?text=${waText}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(6px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        overflowY: 'auto',
      }}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: '18px',
          width: '100%',
          maxWidth: '540px',
          boxShadow: '0 25px 60px -15px rgba(15, 23, 42, 0.3)',
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '92vh',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 22px 14px',
            borderBottom: '1px solid #f1f5f9',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            background: 'linear-gradient(180deg, #f8fafc 0%, #ffffff 100%)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '8px',
                  background: '#eff6ff',
                  color: '#2563eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <LinkIcon size={15} />
              </div>
              <div style={{ fontSize: '16px', fontWeight: 800, color: '#0f172a' }}>
                Send Payment &amp; Checkout Link
              </div>
            </div>
            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px', marginLeft: '36px' }}>
              Lead: <strong style={{ color: '#0f172a' }}>{lead.name}</strong> •{' '}
              <span style={{ color: '#2563eb' }}>{lead.phone}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              background: '#f1f5f9',
              border: 'none',
              borderRadius: '50%',
              width: '30px',
              height: '30px',
              cursor: 'pointer',
              color: '#64748b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.15s ease',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div style={{ padding: '20px 22px', overflowY: 'auto' }}>
          {/* Catalog Type Filter Tabs */}
          <div style={{ marginBottom: '14px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '8px',
              }}
            >
              <label
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  color: '#475569',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                1. Select Program or Course
              </label>
              <span style={{ fontSize: '11px', color: '#64748b' }}>
                {displayedItems.length} available
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                background: '#f1f5f9',
                padding: '3px',
                borderRadius: '10px',
                gap: '4px',
              }}
            >
              <button
                type="button"
                onClick={() => setFilterType('all')}
                style={{
                  flex: 1,
                  padding: '6px 10px',
                  borderRadius: '7px',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: filterType === 'all' ? 700 : 500,
                  background: filterType === 'all' ? '#ffffff' : 'transparent',
                  color: filterType === 'all' ? '#2563eb' : '#64748b',
                  boxShadow: filterType === 'all' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                  cursor: 'pointer',
                }}
              >
                All ({items.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterType('training')}
                style={{
                  flex: 1.3,
                  padding: '6px 10px',
                  borderRadius: '7px',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: filterType === 'training' ? 700 : 500,
                  background: filterType === 'training' ? '#ffffff' : 'transparent',
                  color: filterType === 'training' ? '#2563eb' : '#64748b',
                  boxShadow: filterType === 'training' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                }}
              >
                <Award size={13} /> Internships ({items.filter((i) => i.type === 'training').length})
              </button>
              <button
                type="button"
                onClick={() => setFilterType('course')}
                style={{
                  flex: 1.2,
                  padding: '6px 10px',
                  borderRadius: '7px',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: filterType === 'course' ? 700 : 500,
                  background: filterType === 'course' ? '#ffffff' : 'transparent',
                  color: filterType === 'course' ? '#2563eb' : '#64748b',
                  boxShadow: filterType === 'course' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                }}
              >
                <BookOpen size={13} /> Courses ({items.filter((i) => i.type === 'course').length})
              </button>
            </div>
          </div>

          {/* Program Select Dropdown */}
          <div style={{ marginBottom: '16px' }}>
            <select
              value={selectedSlug}
              onChange={(e) => setSelectedSlug(e.target.value)}
              style={{
                width: '100%',
                padding: '11px 14px',
                borderRadius: '10px',
                border: '1.5px solid #cbd5e1',
                fontSize: '13.5px',
                fontWeight: 600,
                color: '#0f172a',
                background: '#ffffff',
                cursor: 'pointer',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            >
              {filterType === 'all' ? (
                <>
                  <optgroup label="💼 Industrial Training & Internships (4-8 Wks + Letter)">
                    {items
                      .filter((i) => i.type === 'training')
                      .map((p) => (
                        <option key={p.slug} value={p.slug}>
                          {p.title} — ₹{p.price.toLocaleString('en-IN')}
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="📚 Certified Tech Courses & Masterclasses">
                    {items
                      .filter((i) => i.type === 'course')
                      .map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.title} — ₹{c.price.toLocaleString('en-IN')}
                        </option>
                      ))}
                  </optgroup>
                </>
              ) : (
                displayedItems.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.title} — ₹{item.price.toLocaleString('en-IN')}
                  </option>
                ))
              )}
            </select>

            {/* Selected item live price summary pill */}
            {selectedItem && (
              <div
                style={{
                  marginTop: '8px',
                  padding: '8px 12px',
                  background: '#f8fafc',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '12px',
                }}
              >
                <div style={{ color: '#475569', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 700,
                      background: selectedItem.type === 'training' ? '#eff6ff' : '#f0fdf4',
                      color: selectedItem.type === 'training' ? '#1d4ed8' : '#15803d',
                    }}
                  >
                    {selectedItem.type === 'training' ? 'Industrial Internship' : 'Masterclass Course'}
                  </span>
                  <span>{selectedItem.duration}</span>
                </div>
                <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '13px' }}>
                  Base: ₹{selectedItem.price.toLocaleString('en-IN')}
                </div>
              </div>
            )}
          </div>

          {/* Link Type Selector: Direct Fast Payment vs Standard Checkout */}
          <div style={{ marginBottom: '16px' }}>
            <label
              style={{
                display: 'block',
                fontSize: '11px',
                fontWeight: 800,
                color: '#475569',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: '8px',
              }}
            >
              2. Checkout Experience Type
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div
                onClick={() => setLinkMode('direct')}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: linkMode === 'direct' ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                  background: linkMode === 'direct' ? '#eff6ff' : '#f8fafc',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                  <Zap size={14} color="#2563eb" />
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#1e3a8a' }}>
                    Direct Fast Payment
                  </span>
                </div>
                <div style={{ fontSize: '11px', color: '#64748b', lineHeight: 1.3 }}>
                  Pre-fills lead's name, phone, and coupon for instant 1-tap UPI payment.
                </div>
              </div>

              <div
                onClick={() => setLinkMode('checkout')}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: linkMode === 'checkout' ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                  background: linkMode === 'checkout' ? '#eff6ff' : '#f8fafc',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                  <BookOpen size={14} color="#059669" />
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#064e3b' }}>
                    Full Checkout Page
                  </span>
                </div>
                <div style={{ fontSize: '11px', color: '#64748b', lineHeight: 1.3 }}>
                  Standard page with curriculum overview, batch details &amp; review.
                </div>
              </div>
            </div>
          </div>

          {/* Coupon Code Input */}
          <div style={{ marginBottom: '16px' }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '11px',
                fontWeight: 800,
                color: '#475569',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: '8px',
              }}
            >
              <span>
                <Tag size={12} style={{ display: 'inline', marginRight: '4px' }} />
                3. Agent Coupon Code (Optional)
              </span>
              <span style={{ fontSize: '10.5px', color: '#059669', fontWeight: 700 }}>
                Instant Scholarship Discount
              </span>
            </label>
            <input
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="e.g. SCHOLAR50, SPECIAL500, AGENT100"
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                fontSize: '13px',
                fontWeight: 700,
                letterSpacing: '0.05em',
                color: '#0f172a',
                outline: 'none',
                boxSizing: 'border-box',
                background: '#ffffff',
              }}
            />
          </div>

          {/* Note / Call Log */}
          <div style={{ marginBottom: '18px' }}>
            <label
              style={{
                display: 'block',
                fontSize: '11px',
                fontWeight: 800,
                color: '#475569',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: '8px',
              }}
            >
              Note (Logged to Timeline)
            </label>
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. Student requested direct link for weekend batch"
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                fontSize: '13px',
                color: '#0f172a',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Error Message */}
          {error && (
            <div
              style={{
                background: '#fef2f2',
                color: '#dc2626',
                padding: '10px 14px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 600,
                marginBottom: '16px',
                border: '1px solid #fecaca',
              }}
            >
              {error}
            </div>
          )}

          {/* Generated URL Result Box */}
          {generatedUrl && (
            <div
              style={{
                background: '#f0fdf4',
                border: '1.5px solid #86efac',
                borderRadius: '12px',
                padding: '14px',
                marginBottom: '18px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 800, color: '#15803d' }}>
                  <CheckCircle2 size={15} />
                  <span>
                    {linkMode === 'direct' ? 'Direct 1-Click Payment Link Ready' : 'Checkout Link Ready'}
                  </span>
                </div>
                <a
                  href={generatedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    color: '#2563eb',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    textDecoration: 'none',
                  }}
                >
                  Test Link <ExternalLink size={12} />
                </a>
              </div>

              <div
                style={{
                  fontSize: '11.5px',
                  color: '#065f46',
                  wordBreak: 'break-all',
                  background: '#ffffff',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid #bbf7d0',
                  marginBottom: '12px',
                  fontFamily: 'monospace',
                }}
              >
                {generatedUrl}
              </div>

              {/* Action Buttons: Copy and Send WhatsApp */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleCopy}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '9px 14px',
                    background: copied ? '#059669' : '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {copied ? (
                    <>
                      <CheckCircle2 size={15} /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy size={15} /> Copy Link
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleOpenWhatsApp}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '9px 14px',
                    background: '#16a34a',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <MessageCircle size={15} /> Send on WhatsApp
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div
          style={{
            padding: '14px 22px',
            borderTop: '1px solid #f1f5f9',
            background: '#f8fafc',
            display: 'flex',
            gap: '10px',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              flex: 1,
              padding: '11px',
              borderRadius: '10px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#475569',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            style={{
              flex: 2,
              padding: '11px',
              borderRadius: '10px',
              border: 'none',
              background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: 700,
              cursor: loading ? 'wait' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: '0 4px 14px rgba(37, 99, 235, 0.25)',
            }}
          >
            <Sparkles size={15} />
            {loading ? 'Generating Link...' : 'Generate & Send Link'}
          </button>
        </div>
      </div>
    </div>
  );
};
