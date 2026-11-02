'use client';

import React, { useEffect } from 'react';
import { AuthProvider } from '../context/AuthContext';
import { ErrorBoundary } from './ErrorBoundary';

export const ClientProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Intercept chunk loading errors and dynamic import failures across all pages
      const handleWindowError = (e: ErrorEvent | PromiseRejectionEvent) => {
        const error = 'error' in e ? e.error : (e as PromiseRejectionEvent).reason;
        const msg = (error?.message || (typeof error === 'string' ? error : '')).toLowerCase();
        if (
          msg.includes('loading chunk') ||
          msg.includes('chunkloaderror') ||
          msg.includes('dynamically imported') ||
          msg.includes('failed to fetch dynamically')
        ) {
          const reloaded = sessionStorage.getItem('bv_chunk_reloaded');
          if (!reloaded) {
            sessionStorage.setItem('bv_chunk_reloaded', 'true');
            window.location.reload();
          }
        }
      };

      window.addEventListener('error', handleWindowError);
      window.addEventListener('unhandledrejection', handleWindowError);
      return () => {
        window.removeEventListener('error', handleWindowError);
        window.removeEventListener('unhandledrejection', handleWindowError);
      };
    }
  }, []);

  return (
    <AuthProvider>
      <ErrorBoundary>{children}</ErrorBoundary>
    </AuthProvider>
  );
};
