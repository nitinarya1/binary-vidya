'use client';

import React from 'react';
import { getLeadTemperature } from '../../utils/leadTemperature';

interface TemperatureBadgeProps {
  createdAt: string | Date;
  updatedAt?: string | Date;
  compact?: boolean;
}

// Lead temperature carries meaning, so it keeps a colour. Theme tokens where they exist.
const TEMPERATURE_STYLES: Record<string, { color: string; background: string; border: string }> = {
  hot: { color: 'var(--error-text)', background: 'var(--error-light)', border: 'var(--error-border)' },
  warm: { color: 'var(--status-amber-text, #92400e)', background: 'var(--warning-light)', border: 'var(--status-amber-border, #fcd34d)' },
  cold: { color: 'var(--text-muted)', background: 'var(--bg-subtle)', border: 'var(--border-light)' },
};

const SHORT_LABELS: Record<string, string> = { hot: 'Hot', warm: 'Warm', cold: 'Cold' };

export const TemperatureBadge: React.FC<TemperatureBadgeProps> = ({
  createdAt,
  updatedAt,
  compact = false,
}) => {
  const info = getLeadTemperature(createdAt, updatedAt);
  const tone = TEMPERATURE_STYLES[info.temperature] || TEMPERATURE_STYLES.cold;

  return (
    <span
      title={info.description}
      style={{
        display: 'inline-block',
        fontSize: compact ? '11px' : '12px',
        fontWeight: 600,
        padding: compact ? '0 5px' : '1px 6px',
        borderRadius: '4px',
        background: tone.background,
        color: tone.color,
        border: `1px solid ${tone.border}`,
        whiteSpace: 'nowrap',
        cursor: 'help',
        lineHeight: 1.4,
      }}
    >
      {compact ? SHORT_LABELS[info.temperature][0] : SHORT_LABELS[info.temperature]}
    </span>
  );
};
