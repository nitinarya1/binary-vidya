'use client';

import React from 'react';

interface CallbacksBadgeTabProps {
  count: number;
  isActive: boolean;
  onClick: () => void;
}

export const CallbacksBadgeTab: React.FC<CallbacksBadgeTabProps> = ({
  count,
  isActive,
  onClick,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isActive}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        height: '36px',
        padding: '0 12px',
        borderRadius: '8px',
        border: `1px solid ${isActive ? 'var(--brand-primary)' : 'var(--border-strong)'}`,
        background: isActive ? 'var(--brand-tint)' : 'var(--bg-card)',
        color: isActive ? 'var(--brand-text)' : 'var(--text-secondary)',
        fontSize: '13px',
        fontWeight: 600,
        fontFamily: 'inherit',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
        boxSizing: 'border-box',
      }}
    >
      <span>Callbacks due today</span>
      {count > 0 && (
        <span
          style={{
            minWidth: '20px',
            padding: '0 5px',
            borderRadius: '4px',
            background: isActive ? 'var(--brand-primary)' : 'var(--error-light)',
            color: isActive ? '#fff' : 'var(--error-text)',
            fontSize: '12px',
            fontWeight: 600,
            lineHeight: '18px',
            textAlign: 'center',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {count}
        </span>
      )}
    </button>
  );
};
