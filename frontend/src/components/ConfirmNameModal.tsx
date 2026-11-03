'use client';

import React, { useState } from 'react';
import { Award, ShieldCheck, CheckCircle2, X, ArrowRight, Loader2, Sparkles } from 'lucide-react';
import ui from '../styles/ui.module.css';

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
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        background: 'rgba(28, 25, 23, 0.32)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '520px',
          background: 'rgba(var(--surface-rgb), 0.86)',
          backdropFilter: 'blur(30px) saturate(180%)',
          WebkitBackdropFilter: 'blur(30px) saturate(180%)',
          borderRadius: '28px',
          overflow: 'hidden',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 0 0 0.5px rgba(28, 25, 23, 0.08), 0 30px 60px -24px rgba(28, 25, 23, 0.35)',
          border: '1px solid var(--border-light)',
          animation: 'confirmScale 0.2s ease-out',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Ribbon */}
        <div
          style={{
            padding: '24px 28px',
            background: 'linear-gradient(135deg, var(--bg-inverse) 0%, var(--bg-inverse) 100%)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 6px 18px rgba(245, 158, 11, 0.35)',
              }}
            >
              <Award size={26} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Your certificate
                </span>
                <Sparkles size={13} color="#fbbf24" />
              </div>
              <h3 style={{ margin: '2px 0 0', fontSize: '18px', fontWeight: 800, color: '#ffffff' }}>
                Confirm your name
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(var(--surface-rgb), 0.1)',
              border: 'none',
              borderRadius: '8px',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#d6d3d1',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Content & Form */}
        <form onSubmit={handleSubmit} style={{ padding: '26px 28px' }}>
          <div
            style={{
              padding: '14px 16px',
              background: 'var(--bg-soft)',
              border: '1px solid var(--border-light)',
              borderRadius: '12px',
              marginBottom: '20px',
              fontSize: '13px',
              color: 'var(--text-secondary)',
              lineHeight: 1.5,
            }}
          >
            <span style={{ color: 'var(--text-main)', fontWeight: 700, display: 'block', marginBottom: '2px' }}>
              Course
            </span>
            <span style={{ color: '#ea580c', fontWeight: 800 }}>{courseTitle}</span>
          </div>

          <p style={{ margin: '0 0 16px', fontSize: '13.5px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
            Enter your full legal name exactly as it should appear on your verifiable Binary Vidya certificate.
          </p>

          <div style={{ marginBottom: '20px' }}>
            <label
              htmlFor="student-cert-name"
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: 700,
                color: 'var(--text-main)',
                marginBottom: '6px',
              }}
            >
              Full legal name
            </label>
            <input
              id="student-cert-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Nitin Kumar Arya"
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: '10px',
                border: error ? '1.5px solid #ef4444' : '1.5px solid var(--border-strong)',
                fontSize: '14px',
                fontWeight: 600,
                color: 'var(--text-main)',
                outline: 'none',
                boxSizing: 'border-box',
                transition: 'border-color 0.2s',
              }}
              autoFocus
            />
            {error && (
              <span style={{ fontSize: '12px', color: '#ef4444', fontWeight: 600, display: 'block', marginTop: '4px' }}>
                {error}
              </span>
            )}
            <span style={{ fontSize: '11px', color: 'var(--text-light)', display: 'block', marginTop: '6px' }}>
              Filled in from your profile. Edit it if anything looks off.
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', justifyContent: 'flex-end', paddingTop: '10px', borderTop: '1px solid var(--border-light)' }}>
            <button
            className={`${ui.btn} ${ui.glass}`}
              type="button"
              onClick={onClose}
              
            >
              Cancel
            </button>

            <button
            className={`${ui.btn} ${ui.primary}`}
              type="submit"
              disabled={loading}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', opacity: loading ? 0.7 : 1 }}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Generating…
                </>
              ) : (
                <>
                  Get certificate <ArrowRight size={15} />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
