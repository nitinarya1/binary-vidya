'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import styles from './CrmModal.module.css';

interface FollowUpSchedulerModalProps {
  lead: {
    _id: string;
    name: string;
    phone: string;
    followUpAt?: string;
  };
  onClose: () => void;
  onSave: (leadId: string, status: string, note: string, followUpAt: string) => Promise<void>;
}

function formatDatetimeLocal(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const mins = pad(d.getMinutes());
  return `${year}-${month}-${day}T${hours}:${mins}`;
}

export const FollowUpSchedulerModal: React.FC<FollowUpSchedulerModalProps> = ({
  lead,
  onClose,
  onSave,
}) => {
  const getDefaultTime = () => {
    const d = new Date();
    d.setHours(d.getHours() + 2);
    d.setMinutes(0, 0, 0);
    return formatDatetimeLocal(d);
  };

  const [datetime, setDatetime] = useState<string>(
    lead.followUpAt ? formatDatetimeLocal(new Date(lead.followUpAt)) : getDefaultTime()
  );
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const applyPreset = (preset: '2h' | 'evening' | 'tomorrow_morning' | 'tomorrow_evening') => {
    const now = new Date();
    if (preset === '2h') {
      now.setHours(now.getHours() + 2);
    } else if (preset === 'evening') {
      now.setHours(17, 0, 0, 0);
    } else if (preset === 'tomorrow_morning') {
      now.setDate(now.getDate() + 1);
      now.setHours(10, 30, 0, 0);
    } else if (preset === 'tomorrow_evening') {
      now.setDate(now.getDate() + 1);
      now.setHours(16, 0, 0, 0);
    }
    setDatetime(formatDatetimeLocal(now));
  };

  const handleSave = async () => {
    if (!datetime) return;
    setSaving(true);
    try {
      await onSave(lead._id, 'follow_up', note, new Date(datetime).toISOString());
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        onClose();
      }, 700);
    } catch {
      setSaving(false);
    }
  };

  const presets: { key: '2h' | 'evening' | 'tomorrow_morning' | 'tomorrow_evening'; label: string }[] = [
    { key: '2h', label: 'In 2 hours' },
    { key: 'evening', label: 'Today, 5:00 PM' },
    { key: 'tomorrow_morning', label: 'Tomorrow, 10:30 AM' },
    { key: 'tomorrow_evening', label: 'Tomorrow, 4:00 PM' },
  ];

  return (
    <div className={styles.overlay} style={{ zIndex: 9999 }}>
      <div className={styles.panel} role="dialog" aria-modal="true" aria-labelledby="followup-title">
        <div className={styles.header}>
          <div>
            <h2 id="followup-title" className={styles.title}>Schedule a callback</h2>
            <p className={styles.subtitle}>
              {lead.name} · {lead.phone}
            </p>
          </div>
          <button type="button" onClick={onClose} className={styles.close} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className={styles.body}>
          <div className={styles.label}>Quick pick</div>
          <div className={styles.optionGrid} style={{ marginBottom: '16px' }}>
            {presets.map((p) => (
              <button key={p.key} type="button" onClick={() => applyPreset(p.key)} className={styles.option}>
                {p.label}
              </button>
            ))}
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="followup-datetime">
              Date and time
            </label>
            <input
              id="followup-datetime"
              type="datetime-local"
              value={datetime}
              onChange={(e) => setDatetime(e.target.value)}
              className={styles.input}
            />
          </div>

          <label className={styles.label} htmlFor="followup-note">
            Note
          </label>
          <textarea
            id="followup-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Asked us to call after college, around 4 PM, to go over the syllabus"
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
              disabled={saving || saved || !datetime}
              className={`${styles.btnPrimary} ${saved ? styles.btnSuccess : ''}`}
              style={{ cursor: saving ? 'wait' : undefined }}
            >
              {saved ? 'Saved' : saving ? 'Scheduling...' : 'Schedule callback'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
