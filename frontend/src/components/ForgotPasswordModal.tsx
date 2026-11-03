'use client';

import React, { useState, useEffect, useRef } from 'react';
import { apiRequest } from '../lib/api';
import { X, Mail, KeyRound, CheckCircle, ArrowRight, ShieldCheck, RefreshCw, AlertCircle, MessageSquare } from 'lucide-react';
import ui from '../styles/ui.module.css';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialEmail?: string;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  onClose,
  initialEmail = '',
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [email, setEmail] = useState(initialEmail);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  const otpInputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (initialEmail) setEmail(initialEmail);
  }, [initialEmail]);

  useEffect(() => {
    let interval: any;
    if (resendCooldown > 0) {
      interval = setInterval(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendCooldown]);

  if (!isOpen) return null;

  // Step 1: Send OTP to Email
  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError('Enter your registered email or mobile number.');
      return;
    }

    try {
      setLoading(true);
      const res = await apiRequest('/auth/forgot-password/send-otp', {
        method: 'POST',
        body: JSON.stringify({
          identifier: email.trim(),
        }),
      });

      if (res.email) {
        setEmail(res.email);
      }

      setSuccessMsg(res.message || 'We sent a code to your registered email.');
      setStep(2);
      setResendCooldown(20);
      setOtpDigits(['', '', '', '', '', '']);
      setTimeout(() => otpInputsRef.current[0]?.focus(), 100);
    } catch (err: any) {
      setError(err.message || 'We couldn\'t send a code. Check your email or number and try again.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Handle OTP input changes
  const handleOtpChange = (index: number, val: string) => {
    if (val.length > 1) {
      const pasted = val.replace(/\D/g, '').slice(0, 6).split('');
      const updated = [...otpDigits];
      pasted.forEach((char, i) => {
        if (i < 6) updated[i] = char;
      });
      setOtpDigits(updated);
      const nextIdx = Math.min(pasted.length, 5);
      otpInputsRef.current[nextIdx]?.focus();
      return;
    }

    const updated = [...otpDigits];
    updated[index] = val.replace(/\D/g, '');
    setOtpDigits(updated);

    if (val && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  const fullOtp = otpDigits.join('');

  // Step 2: Verify OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullOtp.length < 6) {
      setError('Enter all 6 digits of your code.');
      return;
    }

    try {
      setLoading(true);
      await apiRequest('/auth/forgot-password/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp: fullOtp }),
      });
      setSuccessMsg('Code verified. Now choose a new password.');
      setStep(3);
    } catch (err: any) {
      setError(err.message || 'That code is invalid or expired. Try again.');
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Reset Password
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 6) {
      setError('Use at least 6 characters for your password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords don\'t match. Try again.');
      return;
    }

    try {
      setLoading(true);
      await apiRequest('/auth/forgot-password/reset', {
        method: 'POST',
        body: JSON.stringify({ email, otp: fullOtp, newPassword }),
      });
      setStep(4);
    } catch (err: any) {
      setError(err.message || 'We couldn\'t reset your password. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(28, 25, 23, 0.32)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '470px',
          padding: '32px',
          position: 'relative',
          background: 'rgba(var(--surface-rgb), 0.86)',
          backdropFilter: 'blur(30px) saturate(180%)',
          WebkitBackdropFilter: 'blur(30px) saturate(180%)',
          border: '1px solid var(--border-light)',
          borderRadius: '28px',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 0 0 0.5px rgba(28, 25, 23, 0.08), 0 30px 60px -24px rgba(28, 25, 23, 0.35)',
        }}
      >
        {/* Close Button */}
        <button
            className={`${ui.btn} ${ui.icon}`}
          onClick={onClose}
          id="close-forgot-modal"
          style={{ position: 'absolute', top: '20px', right: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}


        >
          <X size={16} />
        </button>

        {/* Step Indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              style={{
                flex: 1,
                height: '4px',
                borderRadius: '4px',
                background: step >= s ? '#ea580c' : 'var(--bg-muted)',
                transition: 'all 0.3s ease',
              }}
            />
          ))}
        </div>

        {/* Header */}
        <div style={{ marginBottom: '20px' }}>
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-main)', marginBottom: '6px' }}>
            {step === 1 && 'Reset your password'}
            {step === 2 && 'Enter your code'}
            {step === 3 && 'Choose a new password'}
            {step === 4 && 'Password updated'}
          </h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
            {step === 1 && 'Enter your email or mobile number and we\'ll send you a 6-digit code.'}
            {step === 2 && (successMsg || `Check your email for a 6-digit code.`)}
            {step === 3 && 'Use at least 6 characters.'}
            {step === 4 && 'You can now sign in with your new password.'}
          </p>
        </div>

        {/* Alerts */}
        {error && (
          <div
            id="forgot-modal-error"
            style={{
              background: 'var(--error-light)',
              border: '1px solid var(--error-border)',
              color: '#dc2626',
              padding: '10px 14px',
              borderRadius: '10px',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '18px',
            }}
          >
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: Enter Email or Mobile */}
        {step === 1 && (
          <form onSubmit={handleSendOtp}>
            <div style={{ marginBottom: '22px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Email or mobile number <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: 'var(--bg-soft)',
                  border: '1.5px solid var(--border-light)',
                  borderRadius: '12px',
                  padding: '11px 14px',
                  gap: '10px',
                }}
              >
                <Mail size={18} color="var(--text-muted)" />
                <input
                  type="text"
                  id="forgot-email-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@domain.com or +91 98765 43210"
                  required
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-main)',
                    fontSize: '14px',
                    width: '100%',
                  }}
                />
              </div>
            </div>

            <button
            className={`${ui.btn} ${ui.primary} ${ui.lg} ${ui.block}`}
              type="submit"
              id="send-otp-btn"
              disabled={loading}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', opacity: loading ? 0.7 : 1 }}
            >
              {loading ? (
                <>
                  <RefreshCw className="animate-spin" size={16} /> Sending…
                </>
              ) : (
                <>
                  Send code <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        )}

        {/* STEP 2: Enter OTP */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp}>
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '12px', textAlign: 'center' }}>
                6-digit code from your email
              </label>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpInputsRef.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    id={`otp-input-${idx}`}
                    style={{
                      flex: '1 1 0',
                      minWidth: 0,
                      maxWidth: '50px',
                      height: '58px',
                      textAlign: 'center',
                      fontSize: '24px',
                      fontWeight: 700,
                      background: digit ? 'var(--bg-soft)' : 'var(--bg-soft)',
                      border: digit ? '2px solid #ea580c' : '1.5px solid var(--border-strong)',
                      borderRadius: '12px',
                      color: '#ea580c',
                    }}
                  />
                ))}
              </div>
            </div>

            <button
            className={`${ui.btn} ${ui.primary} ${ui.lg} ${ui.block}`}
              type="submit"
              id="verify-otp-btn"
              disabled={loading || fullOtp.length < 6}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', opacity: loading || fullOtp.length < 6 ? 0.6 : 1 }}
            >
              {loading ? (
                <>
                  <RefreshCw className="animate-spin" size={16} /> Verifying…
                </>
              ) : (
                <>
                  Verify code <ShieldCheck size={16} />
                </>
              )}
            </button>

            {/* Resend OTP */}
            <div style={{ textAlign: 'center', marginTop: '16px' }}>
              <button
            className={`${ui.btn} ${ui.plain}`}
                type="button"
                id="resend-otp-btn"
                onClick={() => handleSendOtp()}
                disabled={resendCooldown > 0 || loading}
                
              >
                {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : "Didn't get it? Resend code"}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: Enter New Password */}
        {step === 3 && (
          <form onSubmit={handleResetPassword}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
                New password
              </label>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: 'var(--bg-soft)',
                  border: '1.5px solid var(--border-light)',
                  borderRadius: '12px',
                  padding: '12px 14px',
                  gap: '10px',
                }}
              >
                <KeyRound size={18} color="var(--text-muted)" />
                <input
                  type="password"
                  id="forgot-new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-main)',
                    fontSize: '14px',
                    width: '100%',
                  }}
                />
              </div>
            </div>

            <div style={{ marginBottom: '22px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
                Confirm password
              </label>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: 'var(--bg-soft)',
                  border: '1.5px solid var(--border-light)',
                  borderRadius: '12px',
                  padding: '12px 14px',
                  gap: '10px',
                }}
              >
                <KeyRound size={18} color="var(--text-muted)" />
                <input
                  type="password"
                  id="forgot-confirm-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  required
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-main)',
                    fontSize: '14px',
                    width: '100%',
                  }}
                />
              </div>
            </div>

            <button
            className={`${ui.btn} ${ui.primary} ${ui.lg} ${ui.block}`}
              type="submit"
              id="submit-new-password-btn"
              disabled={loading}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', opacity: loading ? 0.7 : 1 }}
            >
              {loading ? (
                <>
                  <RefreshCw className="animate-spin" size={16} /> Saving…
                </>
              ) : (
                <>
                  Reset password <CheckCircle size={16} />
                </>
              )}
            </button>
          </form>
        )}

        {/* STEP 4: Success */}
        {step === 4 && (
          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <div
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                background: 'var(--bg-soft)',
                border: '2px solid #ea580c',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px auto',
                color: '#ea580c',
              }}
            >
              <CheckCircle size={32} />
            </div>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
              You&apos;re all set. Sign in to your Binary Vidya account.
            </p>
            <button
            className={`${ui.btn} ${ui.primary} ${ui.lg} ${ui.block}`}
              id="back-to-login-btn"
              onClick={onClose}
              
            >
              Back to sign in
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
