import React from 'react';

// The "bv tick" logo, drawn inline so it stays sharp at any size and needs no image
// request. Same paths as public/brand/logo.svg; keep the two in step.
export function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0, display: 'block' }}
    >
      <rect width="100" height="100" rx="24" fill="#ea580c" />
      <g fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 18v58" />
        <path d="M22 58a14 14 0 1 0 28 0a14 14 0 1 0-28 0" />
        <path d="M56 50l11 25l17-52" />
      </g>
    </svg>
  );
}

type Props = {
  size?: number;
  /** Small line under the name, e.g. "Sales CRM". */
  sub?: string;
  className?: string;
};

// Tile + "Binary Vidya" in the heading font. The name uses the page text colour,
// so it reads in both light and dark themes.
export default function BrandLogo({ size = 32, sub, className }: Props) {
  return (
    <span
      className={className}
      style={{ display: 'inline-flex', alignItems: 'center', gap: Math.round(size * 0.3) }}
    >
      <BrandMark size={size} />
      <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
        <span
          style={{
            fontFamily: 'var(--font-outfit), var(--font-heading), sans-serif',
            fontWeight: 800,
            fontSize: Math.round(size * 0.6),
            letterSpacing: '-0.02em',
            color: 'var(--text-main)',
            whiteSpace: 'nowrap',
          }}
        >
          Binary Vidya
        </span>
        {sub && (
          <span
            style={{
              marginTop: 3,
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
            }}
          >
            {sub}
          </span>
        )}
      </span>
    </span>
  );
}
