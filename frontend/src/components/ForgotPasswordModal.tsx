'use client';

import React, { useState, useEffect, useRef } from 'react';
import { apiRequest } from '../lib/api';
import { X } from 'lucide-react';
import m from './Modal.module.css';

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

      setSuccessMsg(res.message || 'If an account matches, we sent a code to its email.');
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
        body: JSON.stringify({ identifier: email.trim(), otp: fullOtp }),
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

    if (newPassword.length < 8) {
      setError('Use at least 8 characters for your password.');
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
        body: JSON.stringify({ identifier: email.trim(), otp: fullOtp, newPassword }),
      });
      setStep(4);
    } catch (err: any) {
      setError(err.message || 'We couldn\'t reset your password. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={m.overlay}>
      <div className={m.panel} role="dialog" aria-modal="true" aria-labelledby="forgot-modal-title">
        <div className={m.header}>
          <div>
            {step < 4 && <p className={m.stepCount}>Step {step} of 3</p>}
            <h2 id="forgot-modal-title" className={m.title}>
              {step === 1 && 'Reset your password'}
              {step === 2 && 'Enter your code'}
              {step === 3 && 'Choose a new password'}
              {step === 4 && 'Password updated'}
            </h2>
            <p className={m.subtitle}>
              {step === 1 && 'Enter your email or mobile number and we\'ll send you a 6-digit code.'}
              {step === 2 && (successMsg || 'Check your email for a 6-digit code.')}
              {step === 3 && 'Use at least 8 characters.'}
              {step === 4 && 'You can now sign in to your Binary Vidya account with your new password.'}
            </p>
          </div>
          <button type="button" className={m.closeBtn} onClick={onClose} id="close-forgot-modal" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className={m.body}>
          {error && (
            <div id="forgot-modal-error" className={m.alert} role="alert">
              {error}
            </div>
          )}

          {step === 1 && (
            <form className={m.form} onSubmit={handleSendOtp}>
              <div className={m.field}>
                <label htmlFor="forgot-email-input" className={m.label}>
                  Email or mobile number
                </label>
                <input
                  type="text"
                  id="forgot-email-input"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com or 9876543210"
                  required
                  className={m.input}
                />
              </div>

              <button className={m.submitBtn} type="submit" id="send-otp-btn" disabled={loading}>
                {loading ? 'Sending…' : 'Send code'}
              </button>
            </form>
          )}

          {step === 2 && (
            <form className={m.form} onSubmit={handleVerifyOtp}>
              <div className={m.otpGroup} role="group" aria-label="6-digit code">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpInputsRef.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    id={`otp-input-${idx}`}
                    aria-label={`Digit ${idx + 1}`}
                    className={m.otpBox}
                  />
                ))}
              </div>

              <button
                className={m.submitBtn}
                type="submit"
                id="verify-otp-btn"
                disabled={loading || fullOtp.length < 6}
              >
                {loading ? 'Verifying…' : 'Verify code'}
              </button>

              <div>
                <button
                  className={m.linkBtn}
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

          {step === 3 && (
            <form className={m.form} onSubmit={handleResetPassword}>
              <div className={m.field}>
                <label htmlFor="forgot-new-password" className={m.label}>
                  New password
                </label>
                <input
                  type="password"
                  id="forgot-new-password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  required
                  className={m.input}
                />
              </div>

              <div className={m.field}>
                <label htmlFor="forgot-confirm-password" className={m.label}>
                  Confirm password
                </label>
                <input
                  type="password"
                  id="forgot-confirm-password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className={m.input}
                />
              </div>

              <button className={m.submitBtn} type="submit" id="submit-new-password-btn" disabled={loading}>
                {loading ? 'Saving…' : 'Reset password'}
              </button>
            </form>
          )}

          {step === 4 && (
            <button className={m.submitBtn} type="button" id="back-to-login-btn" onClick={onClose}>
              Back to sign in
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
