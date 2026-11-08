'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import Link from 'next/link';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[Binary Vidya ErrorBoundary Caught]:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div
          style={{
            minHeight: '60vh',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            padding: '64px 16px',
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
            <h2
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '22px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                lineHeight: 1.25,
              }}
            >
              Something went wrong
            </h2>

            <p style={{ marginTop: '8px', fontSize: '15px', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
              This part of the page failed to load. Reload to try again.
            </p>

            <style>{'.bv-err-action:focus-visible{outline:2px solid var(--brand-primary);outline-offset:2px}.bv-err-action:hover{text-decoration:underline;text-underline-offset:3px}button.bv-err-action:hover{text-decoration:none;background:var(--brand-primary-hover)!important}'}</style>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 20px', marginTop: '24px' }}>
              <button
                type="button"
                className="bv-err-action"
                onClick={this.handleReset}
                style={{
                  height: '42px',
                  padding: '0 18px',
                  background: 'var(--brand-primary)',
                  color: '#fff',
                  borderRadius: '8px',
                  fontSize: '15px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Reload page
              </button>

              <Link
                href="/"
                className="bv-err-action"
                onClick={() => this.setState({ hasError: false, error: null })}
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

    return this.props.children;
  }
}
