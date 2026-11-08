'use client';

import React, { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import styles from './AdminModal.module.css';

export interface CouponItem {
  id?: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number;
  applicableTo: 'all' | 'courses' | 'training';
  isActive: boolean;
  description: string;
  validUntil?: string | null;
  usageCount?: number;
  maxUsageLimit?: number;
  createdAt?: string;
}

interface CouponAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  couponToEdit?: CouponItem | null;
  onSave: (couponData: Partial<CouponItem>) => Promise<void>;
}

export function CouponAdminModal({
  isOpen,
  onClose,
  couponToEdit,
  onSave,
}: CouponAdminModalProps) {
  const isEditing = Boolean(couponToEdit);

  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState<number | ''>(20);
  const [minOrderAmount, setMinOrderAmount] = useState<number | ''>(0);
  const [maxDiscountAmount, setMaxDiscountAmount] = useState<number | ''>(0);
  const [applicableTo, setApplicableTo] = useState<'all' | 'courses' | 'training'>('all');
  const [description, setDescription] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [maxUsageLimit, setMaxUsageLimit] = useState<number | ''>(0);
  const [isActive, setIsActive] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (couponToEdit) {
      setCode(couponToEdit.code || '');
      setDiscountType(couponToEdit.discountType || 'percentage');
      setDiscountValue(couponToEdit.discountValue ?? 20);
      setMinOrderAmount(couponToEdit.minOrderAmount ?? 0);
      setMaxDiscountAmount(couponToEdit.maxDiscountAmount ?? 0);
      setApplicableTo(couponToEdit.applicableTo || 'all');
      setDescription(couponToEdit.description || '');
      setValidUntil(couponToEdit.validUntil ? couponToEdit.validUntil.split('T')[0] : '');
      setMaxUsageLimit(couponToEdit.maxUsageLimit ?? 0);
      setIsActive(couponToEdit.isActive !== false);
    } else {
      setCode('');
      setDiscountType('percentage');
      setDiscountValue(20);
      setMinOrderAmount(0);
      setMaxDiscountAmount(0);
      setApplicableTo('all');
      setDescription('');
      setValidUntil('');
      setMaxUsageLimit(0);
      setIsActive(true);
    }
    setErrorMsg(null);
  }, [couponToEdit, isOpen]);

  if (!isOpen) return null;

  // Live simulation numbers for preview
  const sampleAmount = applicableTo === 'training' ? 2400 : 4999;
  let simulatedSavings = 0;
  if (discountType === 'percentage') {
    const pct = typeof discountValue === 'number' ? discountValue : 0;
    simulatedSavings = Math.round((sampleAmount * pct) / 100);
    const maxCap = typeof maxDiscountAmount === 'number' ? maxDiscountAmount : 0;
    if (maxCap > 0 && simulatedSavings > maxCap) simulatedSavings = maxCap;
  } else {
    const fixedVal = typeof discountValue === 'number' ? discountValue : 0;
    simulatedSavings = Math.min(sampleAmount, fixedVal);
  }
  const simulatedFinal = Math.max(0, sampleAmount - simulatedSavings);

  const handleGenerateCode = () => {
    const prefixes = ['BV', 'LEARN', 'FESTIVE', 'SUPER', 'SUMMER', 'SKILL'];
    const p = prefixes[Math.floor(Math.random() * prefixes.length)];
    const val = typeof discountValue === 'number' && discountValue > 0 ? discountValue : '25';
    setCode(`${p}${val}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!cleanCode || cleanCode.length < 3) {
      setErrorMsg('Coupon code must be at least 3 alphanumeric characters (e.g., WELCOME20, FLAT500).');
      return;
    }

    const val = Number(discountValue);
    if (isNaN(val) || val <= 0) {
      setErrorMsg('Discount value must be a valid positive number.');
      return;
    }

    if (discountType === 'percentage' && val > 100) {
      setErrorMsg('Percentage discount cannot exceed 100%.');
      return;
    }

    try {
      setSubmitting(true);
      await onSave({
        code: cleanCode,
        discountType,
        discountValue: val,
        minOrderAmount: Number(minOrderAmount) || 0,
        maxDiscountAmount: discountType === 'percentage' ? (Number(maxDiscountAmount) || 0) : 0,
        applicableTo,
        description: description.trim(),
        validUntil: validUntil ? new Date(validUntil).toISOString() : null,
        maxUsageLimit: Number(maxUsageLimit) || 0,
        isActive,
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save coupon.');
    } finally {
      setSubmitting(false);
    }
  };

  const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

  return (
    <div
      className={`${styles.overlay} ${styles.overlayTop}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.panel} role="dialog" aria-modal="true" aria-labelledby="coupon-modal-title">
        <div className={styles.header}>
          <div>
            <h2 id="coupon-modal-title" className={styles.title}>
              {isEditing ? `Edit coupon ${couponToEdit?.code}` : 'New coupon'}
            </h2>
            <p className={styles.subtitle}>Code, discount, where it applies and when it expires.</p>
          </div>
          <button type="button" onClick={onClose} className={styles.closeBtn} aria-label="Close" title="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={`${styles.body} ${styles.form}`}>
          {errorMsg && (
            <div className={`${styles.notice} ${styles.noticeError} ${styles.noticeFlush}`} role="alert">
              <span>{errorMsg}</span>
            </div>
          )}

          <div className={styles.grid}>
            <div className={styles.field}>
              <div className={styles.labelRow}>
                <label htmlFor="coupon-code" className={styles.label}>
                  Code
                </label>
                <button type="button" onClick={handleGenerateCode} className={styles.linkBtn}>
                  Generate
                </button>
              </div>
              <input
                id="coupon-code"
                type="text"
                required
                placeholder="e.g. FESTIVE25"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                className={`${styles.input} ${styles.mono}`}
              />
              <span className={styles.hint}>Letters, numbers, - and _. Converted to uppercase.</span>
            </div>

            <div className={styles.field}>
              <span className={styles.label}>Status</span>
              <label className={styles.checkboxRow}>
                <input type="checkbox" checked={isActive} onChange={() => setIsActive(!isActive)} />
                <span>Active</span>
              </label>
              <span className={styles.hint}>
                {isActive ? 'Students can apply this code.' : 'Saved but cannot be applied.'}
              </span>
            </div>
          </div>

          <div className={styles.field}>
            <span className={styles.label} id="coupon-type-label">
              Discount type
            </span>
            <div className={styles.segmented} role="group" aria-labelledby="coupon-type-label">
              <button
                type="button"
                aria-pressed={discountType === 'percentage'}
                onClick={() => setDiscountType('percentage')}
                className={`${styles.segment} ${discountType === 'percentage' ? styles.segmentActive : ''}`}
              >
                Percentage (%)
              </button>
              <button
                type="button"
                aria-pressed={discountType === 'fixed'}
                onClick={() => setDiscountType('fixed')}
                className={`${styles.segment} ${discountType === 'fixed' ? styles.segmentActive : ''}`}
              >
                Fixed amount (₹)
              </button>
            </div>
          </div>

          <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="coupon-value" className={styles.label}>
                {discountType === 'percentage' ? 'Percentage off' : 'Amount off'}
              </label>
              <div className={styles.inputWrap}>
                <input
                  id="coupon-value"
                  type="number"
                  min="1"
                  max={discountType === 'percentage' ? '100' : '50000'}
                  step="1"
                  required
                  placeholder={discountType === 'percentage' ? '20' : '500'}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value === '' ? '' : Number(e.target.value))}
                  className={`${styles.input} ${styles.inputWithSuffix}`}
                />
                <span className={styles.suffix}>{discountType === 'percentage' ? '%' : '₹'}</span>
              </div>
              <span className={styles.hint}>
                {discountType === 'percentage' ? 'Between 1 and 100.' : 'Taken off the order total.'}
              </span>
            </div>

            <div className={styles.field}>
              <label htmlFor="coupon-scope" className={styles.label}>
                Applies to
              </label>
              <select
                id="coupon-scope"
                value={applicableTo}
                onChange={(e: any) => setApplicableTo(e.target.value)}
                className={styles.input}
              >
                <option value="all">Courses and training</option>
                <option value="courses">Courses only</option>
                <option value="training">Training and internship only</option>
              </select>
            </div>
          </div>

          <p className={styles.preview}>
            On a {inr(sampleAmount)} order the student saves <strong>{inr(simulatedSavings)}</strong> and pays{' '}
            <strong>{inr(simulatedFinal)}</strong>.
          </p>

          <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="coupon-min" className={styles.label}>
                Minimum order (₹)
              </label>
              <input
                id="coupon-min"
                type="number"
                min="0"
                placeholder="0 = no minimum"
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(e.target.value === '' ? '' : Number(e.target.value))}
                className={styles.input}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="coupon-cap" className={styles.label}>
                Maximum discount (₹)
              </label>
              <input
                id="coupon-cap"
                type="number"
                min="0"
                disabled={discountType === 'fixed'}
                placeholder={discountType === 'fixed' ? 'Not used for fixed' : '0 = no cap'}
                value={discountType === 'fixed' ? '' : maxDiscountAmount}
                onChange={(e) => setMaxDiscountAmount(e.target.value === '' ? '' : Number(e.target.value))}
                className={styles.input}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="coupon-expiry" className={styles.label}>
                Expires on <span className={styles.optional}>(optional)</span>
              </label>
              <input
                id="coupon-expiry"
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className={styles.input}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="coupon-description" className={styles.label}>
              Description <span className={styles.optional}>(optional)</span>
            </label>
            <textarea
              id="coupon-description"
              rows={2}
              placeholder="e.g. 20% off for community members"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={styles.input}
            />
          </div>

          <div className={styles.footer}>
            <button type="button" onClick={onClose} disabled={submitting} className={styles.secondaryBtn}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={styles.primaryBtn}>
              {submitting ? (
                <>
                  <Loader2 size={15} className={styles.spin} /> Saving...
                </>
              ) : isEditing ? (
                'Save changes'
              ) : (
                'Create coupon'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
