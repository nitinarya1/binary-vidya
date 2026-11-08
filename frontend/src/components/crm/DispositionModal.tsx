'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import styles from './CrmModal.module.css';

type LeadStatus = 'new' | 'contacted' | 'interested' | 'follow_up' | 'converted' | 'not_interested' | 'no_answer' | 'invalid';

const STATUS_OPTIONS: { value: LeadStatus; label: string }[] = [
  { value: 'interested', label: 'Interested' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'follow_up', label: 'Follow up' },
  { value: 'converted', label: 'Converted' },
  { value: 'not_interested', label: 'Not interested' },
  { value: 'no_answer', label: 'No answer' },
  { value: 'invalid', label: 'Invalid number' },
  { value: 'new', label: 'New / reset' },
];

interface DispositionModalProps {
  lead: {
    _id: string;
    name: string;
    phone: string;
    status: LeadStatus;
    statusUpdatedByName?: string;
    statusUpdatedAt?: string;
    callNotes?: {
      agentId: string;
      agentName: string;
      note: string;
      status: LeadStatus;
      createdAt: string;
    }[];
  } | null;
  onClose: () => void;
  onSave: (leadId: string, status: LeadStatus, note: string) => Promise<void>;
}

export const DispositionModal: React.FC<DispositionModalProps> = ({ lead, onClose, onSave }) => {
  const [status, setStatus] = useState<LeadStatus>(lead?.status || 'contacted');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  if (!lead) return null;

  const lastUpdatedBy =
    lead.statusUpdatedByName ||
    lead.callNotes?.[lead.callNotes.length - 1]?.agentName;

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(lead._id, status, note);
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        onClose();
      }, 800);
    } catch {
      setSaving(false);
    }
  };

  const currentLabel = STATUS_OPTIONS.find((s) => s.value === lead.status)?.label || lead.status;

  return (
    <div className={styles.overlay} style={{ zIndex: 9000 }}>
      <div className={styles.panel} role="dialog" aria-modal="true" aria-labelledby="disposition-title">
        <div className={styles.header}>
          <div>
            <h2 id="disposition-title" className={styles.title}>Log call outcome</h2>
            <p className={styles.subtitle}>
              {lead.name} · {lead.phone}
            </p>
          </div>
          <button type="button" onClick={onClose} className={styles.close} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className={styles.body}>
          <div className={styles.metaRow}>
            <span>
              Current status:{' '}
              <span className={`${styles.tone} ${styles.statusText}`} data-status={lead.status}>
                {currentLabel}
              </span>
            </span>
            {lastUpdatedBy && (
              <span>
                Updated by <strong>{lastUpdatedBy}</strong>
              </span>
            )}
          </div>

          <div className={styles.label}>New outcome</div>
          <div className={styles.optionGrid}>
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatus(opt.value)}
                aria-pressed={status === opt.value}
                data-status={opt.value}
                className={`${styles.option} ${styles.tone}`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className={styles.label} htmlFor="disposition-note">
            Note <span className={styles.hint}>(optional)</span>
          </label>
          <textarea
            id="disposition-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What happened on the call"
            rows={3}
            className={styles.textarea}
          />

          <div className={styles.actions}>
            <button type="button" onClick={onClose} className={styles.btnSecondary}>
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || saved}
              className={`${styles.btnPrimary} ${saved ? styles.btnSuccess : ''}`}
              style={{ cursor: saving ? 'wait' : undefined }}
            >
              {saved ? 'Saved' : saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
