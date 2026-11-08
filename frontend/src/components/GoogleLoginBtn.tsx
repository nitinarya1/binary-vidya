'use client';

import React, { useState } from 'react';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext';

interface GoogleLoginBtnProps {
  onSuccess?: (user: any) => void;
  onError?: (msg: string) => void;
}

const CLIENT_ID = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '').trim();

/** True when a real Google OAuth client ID is configured for this build. */
export const isGoogleConfigured = CLIENT_ID.length > 10 && !CLIENT_ID.includes('dummy');

// Uses Google's official button, which returns a signed ID token that the server verifies.
// Renders nothing when Google sign-in isn't configured, so visitors never see setup notes.
// The Google Identity script is loaded only where this button renders.
export const GoogleLoginBtn: React.FC<GoogleLoginBtnProps> = (props) => {
  if (!isGoogleConfigured) return null;
  return (
    <GoogleOAuthProvider clientId={CLIENT_ID}>
      <GoogleLoginBtnInner {...props} />
    </GoogleOAuthProvider>
  );
};

const GoogleLoginBtnInner: React.FC<GoogleLoginBtnProps> = ({ onSuccess, onError }) => {
  const { googleAuth } = useAuth();
  const [busy, setBusy] = useState(false);

  const handleSuccess = async (credentialResponse: { credential?: string }) => {
    if (!credentialResponse.credential) {
      onError?.("Google didn't return your sign-in details. Try again.");
      return;
    }
    try {
      setBusy(true);
      const authUser = await googleAuth({ credential: credentialResponse.credential });
      if (onSuccess) onSuccess(authUser);
      else window.location.href = '/my-learning';
    } catch (err: any) {
      onError?.(err.message || "We couldn't verify your Google sign-in. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', width: '100%', opacity: busy ? 0.6 : 1 }}>
      <GoogleLogin
        onSuccess={handleSuccess}
        onError={() => onError?.('Google sign-in failed. Try again.')}
        theme="outline"
        size="large"
        text="continue_with"
        shape="rectangular"
        width="356"
      />
    </div>
  );
};
