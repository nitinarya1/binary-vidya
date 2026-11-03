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
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        background: 'var(--bg-soft)',
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '460px',
          background: 'var(--bg-card)',
          borderRadius: '20px',
          padding: '36px 32px',
          boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.08), 0 0 1px rgba(0, 0, 0, 0.1)',
          border: '1px solid var(--border-light)',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '18px',
            background: 'linear-gradient(135deg, var(--bg-soft) 0%, var(--bg-subtle) 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
            border: '1px solid var(--border-light)',
          }}
        >
          <svg
            width="30"
            height="30"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ea580c"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
          </svg>
        </div>

        <h2
          style={{
            fontSize: '22px',
            fontWeight: 700,
            color: 'var(--text-main)',
            marginBottom: '8px',
            letterSpacing: '-0.3px',
          }}
        >
          New Version Available
        </h2>

        <p
          style={{
            fontSize: '14px',
            lineHeight: 1.6,
            color: 'var(--text-muted)',
            marginBottom: '28px',
          }}
        >
          A new application update was deployed. Please refresh the page to load the latest verified portal experience.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button
            onClick={handleHardRefresh}
            style={{
              width: '100%',
              padding: '13px 20px',
              borderRadius: '12px',
              border: 'none',
              background: '#ea580c',
              color: '#ffffff',
              fontSize: '14.5px',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(234, 88, 12, 0.25)',
              transition: 'all 0.15s ease',
            }}
          >
            Refresh Application
          </button>

          <Link
            href="/"
            style={{
              width: '100%',
              padding: '12px 20px',
              borderRadius: '12px',
              border: '1px solid var(--border-light)',
              background: 'var(--bg-soft)',
              color: 'var(--text-secondary)',
              fontSize: '14px',
              fontWeight: 600,
              textDecoration: 'none',
              display: 'inline-block',
              boxSizing: 'border-box',
            }}
          >
            Return to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
