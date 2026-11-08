'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Check if error is related to chunk loading or dynamic imports
    const msg = (error?.message || '').toLowerCase();
    const isChunkError =
      msg.includes('chunk') ||
      msg.includes('loading') ||
      msg.includes('dynamically imported') ||
      msg.includes('failed to fetch') ||
      msg.includes('network');

    if (isChunkError) {
      // Automatic silent reload for version updates
      const hasReloaded = sessionStorage.getItem('bv_chunk_reloaded');
      if (!hasReloaded) {
        sessionStorage.setItem('bv_chunk_reloaded', 'true');
        window.location.reload();
        return;
      }
    }
  }, [error]);

  const handleHardRefresh = () => {
    try {
      sessionStorage.removeItem('bv_chunk_reloaded');
    } catch {}
    window.location.reload();
  };

  return (
    <div
      style={{
        minHeight: '70vh',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '80px 16px',
        background: 'var(--bg-soft)',
        color: 'var(--text-main)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '440px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-light)',
          borderRadius: '12px',
          padding: '28px',
        }}
      >
        <h1
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: '22px',
            fontWeight: 700,
            letterSpacing: '-0.02em',
            lineHeight: 1.25,
          }}
        >
          This page didn&apos;t load
        </h1>

        <p
          style={{
            marginTop: '8px',
            fontSize: '15px',
            lineHeight: 1.6,
            color: 'var(--text-secondary)',
          }}
        >
          This usually happens right after we release an update. Refreshing the page normally fixes it.
        </p>

        <style>{'.bv-err-action:focus-visible{outline:2px solid var(--brand-primary);outline-offset:2px}.bv-err-action:hover{text-decoration:underline;text-underline-offset:3px}button.bv-err-action:hover{text-decoration:none;background:var(--brand-primary-hover)!important}'}</style>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 20px', marginTop: '24px' }}>
          <button
            type="button"
            className="bv-err-action"
            onClick={handleHardRefresh}
            style={{
              height: '42px',
              padding: '0 18px',
              borderRadius: '8px',
              background: 'var(--brand-primary)',
              color: '#fff',
              fontSize: '15px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Refresh page
          </button>

          <Link
            href="/"
            className="bv-err-action"
            style={{
              fontSize: '15px',
              fontWeight: 600,
              color: 'var(--brand-text)',
            }}
          >
            Go to the home page
          </Link>
        </div>
      </div>
    </div>
  );
}
