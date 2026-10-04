'use client';

import React, { useState, useEffect } from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider } from '../context/AuthContext';
import { ErrorBoundary } from './ErrorBoundary';

export const ClientProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [clientId, setClientId] = useState<string>(
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || 'dummy-google-client-id.apps.googleusercontent.com'
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('bv_custom_google_client_id');
      if (stored && stored.trim().length > 10) {
        setClientId(stored.trim());
      }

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
    <GoogleOAuthProvider clientId={clientId}>
      <AuthProvider>
        <ErrorBoundary>{children}</ErrorBoundary>
      </AuthProvider>
    </GoogleOAuthProvider>
  );
};
