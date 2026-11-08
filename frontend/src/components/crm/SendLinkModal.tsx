'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { X, ExternalLink } from 'lucide-react';
import styles from './CrmModal.module.css';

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

export const SendLinkModal: React.FC<SendLinkModalProps> = ({ lead, onClose }) => {
  const [items, setItems] = useState<SelectableItem[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'training' | 'course'>('all');
  const [selectedSlug, setSelectedSlug] = useState('');
  const [linkMode, setLinkMode] = useState<'direct' | 'checkout'>('direct');
  const [couponCode, setCouponCode] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [generatedUrl, setGeneratedUrl] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  // Dynamically load active courses and internship programs from live API
  useEffect(() => {
    let isMounted = true;

    async function loadCatalog() {
      try {
        setLoadingCatalog(true);
        const [trainingRes, coursesRes] = await Promise.allSettled([
          fetch('/api/training-internship').then((r) => r.json()),
          fetch('/api/courses').then((r) => r.json()),
        ]);

        const merged: SelectableItem[] = [];

        // 1. Process Training & Internships (Only real ones from database)
        if (trainingRes.status === 'fulfilled' && trainingRes.value?.success && Array.isArray(trainingRes.value.programs)) {
          trainingRes.value.programs.forEach((p: any) => {
            if (p.status !== 'closed') {
              merged.push({
                id: p.id || p._id || p.slug,
                slug: p.slug,
                title: p.title,
                price: p.pricing?.trainingPrice !== undefined ? Number(p.pricing.trainingPrice) : 2400,
                type: 'training',
                duration: p.rawDuration || p.duration?.total || '2 Months',
                badge: p.track || 'Internship',
              });
            }
          });
        }

        // 2. Process Courses (Only real ones from database)
        if (coursesRes.status === 'fulfilled' && coursesRes.value?.success && Array.isArray(coursesRes.value.courses)) {
          coursesRes.value.courses.forEach((c: any) => {
            if (c.status === 'active' && !merged.some((m) => m.slug === c.slug)) {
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

        if (isMounted) {
          setItems(merged);
          if (merged.length > 0) {
            setSelectedSlug((prev) => prev && merged.some((m) => m.slug === prev) ? prev : merged[0].slug);
          }
        }
      } catch (err) {
        console.warn('Could not load live catalog in SendLinkModal:', err);
      } finally {
        if (isMounted) setLoadingCatalog(false);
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

  const trainingCount = items.filter((i) => i.type === 'training').length;
  const courseCount = items.filter((i) => i.type === 'course').length;
  const priceLabel = (item: SelectableItem) => `${item.title} · ₹${item.price.toLocaleString('en-IN')}`;

  return (
    <div className={styles.overlay} style={{ zIndex: 9999 }}>
      <div
        className={`${styles.panel} ${styles.panelMedium}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="send-link-title"
      >
        <div className={styles.header}>
          <div>
            <h2 id="send-link-title" className={styles.title}>Send payment link</h2>
            <p className={styles.subtitle}>
              {lead.name} · {lead.phone}
            </p>
          </div>
          <button type="button" onClick={onClose} className={styles.close} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className={styles.body}>
          <div className={styles.field}>
            <div className={styles.labelRow}>
              <label className={styles.label} htmlFor="send-link-item">
                Program or course
              </label>
              <span className={styles.hint}>{displayedItems.length} available</span>
            </div>

            <div className={styles.segmented} role="group" aria-label="Filter by type">
              <button
                type="button"
                onClick={() => setFilterType('all')}
                aria-pressed={filterType === 'all'}
                className={styles.segment}
              >
                All ({items.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterType('training')}
                aria-pressed={filterType === 'training'}
                className={styles.segment}
              >
                Internships ({trainingCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterType('course')}
                aria-pressed={filterType === 'course'}
                className={styles.segment}
              >
                Courses ({courseCount})
              </button>
            </div>

            {items.length === 0 ? (
              <div className={styles.emptyBox}>
                {loadingCatalog ? 'Loading programs and courses...' : 'No active programs or courses found.'}
              </div>
            ) : (
              <select
                id="send-link-item"
                value={selectedSlug}
                onChange={(e) => setSelectedSlug(e.target.value)}
                className={styles.select}
              >
                {filterType === 'all' ? (
                  <>
                    {items.some((i) => i.type === 'training') && (
                      <optgroup label="Training and internships (4-8 weeks, with letter)">
                        {items
                          .filter((i) => i.type === 'training')
                          .map((p) => (
                            <option key={p.slug} value={p.slug}>
                              {priceLabel(p)}
                            </option>
                          ))}
                      </optgroup>
                    )}
                    {items.some((i) => i.type === 'course') && (
                      <optgroup label="Courses">
                        {items
                          .filter((i) => i.type === 'course')
                          .map((c) => (
                            <option key={c.slug} value={c.slug}>
                              {priceLabel(c)}
                            </option>
                          ))}
                      </optgroup>
                    )}
                  </>
                ) : (
                  displayedItems.map((item) => (
                    <option key={item.slug} value={item.slug}>
                      {priceLabel(item)}
                    </option>
                  ))
                )}
              </select>
            )}

            {selectedItem && (
              <div className={styles.summary}>
                <span>
                  {selectedItem.type === 'training' ? 'Internship' : 'Course'}
                  {selectedItem.duration ? ` · ${selectedItem.duration}` : ''}
                </span>
                <span>
                  Base price <strong>₹{selectedItem.price.toLocaleString('en-IN')}</strong>
                </span>
              </div>
            )}
          </div>

          <div className={styles.field}>
            <div className={styles.label}>Link type</div>
            <div className={styles.choiceGrid}>
              <button
                type="button"
                onClick={() => setLinkMode('direct')}
                aria-pressed={linkMode === 'direct'}
                className={styles.choice}
              >
                <span className={styles.choiceTitle}>Direct payment</span>
                <span className={styles.choiceText}>
                  Pre-fills the lead&apos;s name, phone and coupon so they can pay by UPI straight away.
                </span>
              </button>
              <button
                type="button"
                onClick={() => setLinkMode('checkout')}
                aria-pressed={linkMode === 'checkout'}
                className={styles.choice}
              >
                <span className={styles.choiceTitle}>Checkout page</span>
                <span className={styles.choiceText}>
                  The standard page with curriculum, batch details and review.
                </span>
              </button>
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="send-link-coupon">
              Coupon code <span className={styles.hint}>(optional)</span>
            </label>
            <input
              id="send-link-coupon"
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="e.g. SCHOLAR50"
              className={`${styles.input} ${styles.mono}`}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="send-link-note">
              Note <span className={styles.hint}>(saved to the lead&apos;s timeline)</span>
            </label>
            <input
              id="send-link-note"
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. Asked for a direct link for the weekend batch"
              className={styles.input}
            />
          </div>

          {error && (
            <div className={styles.error} role="alert">
              {error}
            </div>
          )}

          {generatedUrl && (
            <div className={styles.result}>
              <div className={styles.resultHead}>
                <span>{linkMode === 'direct' ? 'Payment link ready' : 'Checkout link ready'}</span>
                <a href={generatedUrl} target="_blank" rel="noopener noreferrer" className={styles.textLink}>
                  Open <ExternalLink size={13} />
                </a>
              </div>

              <div className={styles.urlBox}>{generatedUrl}</div>

              <div className={styles.resultActions}>
                <button type="button" onClick={handleCopy} className={styles.btnSecondary}>
                  {copied ? 'Copied' : 'Copy link'}
                </button>
                <button type="button" onClick={handleOpenWhatsApp} className={styles.btnSecondary}>
                  Send on WhatsApp
                </button>
              </div>
            </div>
          )}
        </div>

        <div className={styles.footer}>
          <button type="button" onClick={onClose} className={styles.btnSecondary}>
            Cancel
          </button>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className={styles.btnPrimary}
            style={{ cursor: loading ? 'wait' : undefined }}
          >
            {loading ? 'Generating...' : 'Generate link'}
          </button>
        </div>
      </div>
    </div>
  );
};
