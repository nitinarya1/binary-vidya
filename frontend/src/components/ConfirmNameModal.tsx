'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import m from './Modal.module.css';

interface ConfirmNameModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultName: string;
  courseTitle: string;
  onConfirm: (confirmedName: string) => Promise<void> | void;
  loading?: boolean;
}

export const ConfirmNameModal: React.FC<ConfirmNameModalProps> = ({
  isOpen,
  onClose,
  defaultName,
  courseTitle,
  onConfirm,
  loading = false,
}) => {
  const [name, setName] = useState(defaultName || '');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Enter your full legal name.');
      return;
    }
    setError(null);
    onConfirm(name.trim());
  };

  return (
    <div className={`${m.overlay} ${m.overlayTop}`} onClick={onClose}>
      <div
        className={`${m.panel} ${m.panelWide}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-name-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={m.header}>
          <div>
            <h2 id="confirm-name-title" className={m.title}>
              Confirm the name on your certificate
            </h2>
            <p className={m.subtitle}>
              Enter your full legal name exactly as it should appear on your verifiable Binary Vidya certificate.
            </p>
          </div>
          <button type="button" className={m.closeBtn} onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form className={`${m.body} ${m.form}`} onSubmit={handleSubmit}>
          <dl className={m.facts}>
            <dt>Course</dt>
            <dd>{courseTitle}</dd>
          </dl>

          <div className={m.field}>
            <label htmlFor="student-cert-name" className={m.label}>
              Full legal name
            </label>
            <input
              id="student-cert-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Nitin Kumar Arya"
              aria-invalid={!!error}
              aria-describedby="student-cert-name-hint"
              className={`${m.input} ${error ? m.inputInvalid : ''}`}
              autoFocus
            />
            {error && (
              <span className={m.fieldError} role="alert">
                {error}
              </span>
            )}
            <span id="student-cert-name-hint" className={m.hint}>
              Filled in from your profile. Edit it if anything looks off.
            </span>
          </div>

          <div className={m.footer}>
            <button className={m.secondaryBtn} type="button" onClick={onClose}>
              Cancel
            </button>
            <button className={m.submitBtn} type="submit" disabled={loading}>
              {loading ? 'Generating…' : 'Get certificate'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
