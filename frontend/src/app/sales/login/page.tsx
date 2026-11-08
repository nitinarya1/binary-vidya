'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCrm } from '../../../context/CrmContext';
import { ForgotPasswordModal } from '../../../components/ForgotPasswordModal';
import styles from '../sales.module.css';
import { Eye, EyeOff } from 'lucide-react';

type CrmAuthMode = 'signin' | 'first-login-change-password' | 'superadmin-otp';

export default function SalesLoginPage() {
  const { crmUser, loading, login, changeFirstPassword, verifyOtp } = useCrm();
  const router = useRouter();

  // Mode: Sign In, First-Time Change Password, or Super Admin 2FA OTP
  const [mode, setMode] = useState<CrmAuthMode>('signin');

  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // First Login Force Change Password State
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Status & Feedback
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);

  // Super Admin 2FA State
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [maskedEmail, setMaskedEmail] = useState('');
  const otpInputsRef = useRef<(HTMLInputElement | null)[]>([]);

  // If already authenticated and not in first-login mode, redirect to /sales
  useEffect(() => {
    if (!loading && crmUser) {
      if (crmUser.mustChangePassword) {
        setMode('first-login-change-password');
      } else {
        router.replace('/sales');
      }
    }
  }, [loading, crmUser, router]);

  // Resend OTP countdown timer (20 seconds)
  useEffect(() => {
    let interval: any;
    if (resendCooldown > 0) {
      interval = setInterval(() => setResendCooldown((prev) => prev - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [resendCooldown]);

  // =========================================================================
  // 1. Handle Sign In (Email + Password for Agents; OTP for Super Admin)
  // =========================================================================
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Please enter your work email address.');
      return;
    }
    if (!password) {
      setError('Please enter your account password.');
      return;
    }

    setError('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const res = await login(cleanEmail, password);

      // Accounts that need an emailed code (super admin 2FA)
      if (res.requireOtp) {
        setMode('superadmin-otp');
        setMaskedEmail(res.maskedEmail || cleanEmail);
        setSuccessMsg(res.message || `A 6-digit verification code has been sent to ${cleanEmail}`);
        setResendCooldown(20);
        setOtpDigits(['', '', '', '', '', '']);
        setTimeout(() => otpInputsRef.current[0]?.focus(), 100);
        return;
      }

      // First-time agent login: Must change temporary password
      if (res.mustChangePassword) {
        setMode('first-login-change-password');
        setSuccessMsg('Temporary password accepted. Set a new password to continue.');
        return;
      }

      // Normal Agent login success
      if (res.success) {
        router.replace('/sales');
      } else {
        setError(res.message || 'Invalid email or password.');
      }
    } catch (err: any) {
      setError(err?.message || 'Login failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // 2. Handle First Login: Create Permanent Password
  // =========================================================================
  const handleChangeFirstPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!newPassword || newPassword.length < 6) {
      setError('Your new password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await changeFirstPassword(newPassword);
      if (res.success) {
        setSuccessMsg('Password saved. Opening the CRM...');
        setTimeout(() => router.replace('/sales'), 600);
      } else {
        setError(res.message || 'Failed to update permanent password.');
      }
    } catch (err: any) {
      setError(err?.message || 'Error saving new password. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // 3. Handle Super Admin 2FA OTP Verification
  // =========================================================================
  const handleVerifySuperAdminOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOtp = otpDigits.join('').trim();
    if (cleanOtp.length !== 6) {
      setError('Please enter the complete 6-digit verification code.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const res = await verifyOtp(email.trim(), cleanOtp);
      if (res.success) {
        setSuccessMsg('Code verified. Opening the CRM...');
        setTimeout(() => router.replace('/sales'), 400);
      } else {
        setError(res.message || 'Invalid or expired code. Please try again.');
      }
    } catch (err: any) {
      setError(err?.message || 'Verification error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Super Admin OTP digit change handler
  const handleOtpDigitChange = (index: number, val: string) => {
    if (val.length > 1) {
      const pasted = val.replace(/\D/g, '').slice(0, 6).split('');
      const updated = [...otpDigits];
      pasted.forEach((char, idx) => {
        if (index + idx < 6) updated[index + idx] = char;
      });
      setOtpDigits(updated);
      const nextIdx = Math.min(index + pasted.length, 5);
      otpInputsRef.current[nextIdx]?.focus();
      return;
    }

    const cleanChar = val.replace(/\D/g, '');
    const updated = [...otpDigits];
    updated[index] = cleanChar;
    setOtpDigits(updated);

    if (cleanChar && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  const handleResendSuperAdminOtp = async () => {
    if (resendCooldown > 0 || submitting) return;
    setError('');
    setSuccessMsg('');
    try {
      setSubmitting(true);
      const res = await login(email.trim(), password);
      if (res.requireOtp) {
        setSuccessMsg('We sent a new 6-digit code to your email.');
        setResendCooldown(20);
        setOtpDigits(['', '', '', '', '', '']);
        setTimeout(() => otpInputsRef.current[0]?.focus(), 100);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to resend code.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.loadingScreen}>
        <span className={styles.panelNote}>Loading...</span>
      </div>
    );
  }

  const otpComplete = otpDigits.join('').length === 6;

  return (
    <div className={styles.loginPage}>
      <div className={styles.loginWrap}>
        <Link href="/" className={styles.loginBrand}>
          <Image
            src="/images/binary-vidya-icon-192.png?v=5"
            alt=""
            width={32}
            height={32}
            style={{ width: '32px', height: '32px', objectFit: 'contain' }}
            priority
          />
          <Image
            src="/images/binary-vidya-wordmark.png?v=5"
            alt="Binary Vidya"
            width={120}
            height={24}
            style={{ height: '20px', width: 'auto', objectFit: 'contain' }}
            priority
          />
        </Link>

        <div className={styles.loginCard}>
          {/* Step 1: email and password */}
          {mode === 'signin' && (
            <>
              <h1 className={styles.loginTitle}>Sign in to the sales CRM</h1>
              <p className={styles.loginIntro}>Use your work email and password.</p>
            </>
          )}

          {/* Step 2: first sign-in, replace the temporary password */}
          {mode === 'first-login-change-password' && (
            <>
              <h1 className={styles.loginTitle}>Set a new password</h1>
              <p className={styles.loginIntro}>
                You signed in with a temporary password. Choose a new one before you open the CRM.
              </p>
            </>
          )}

          {/* Step 3: emailed verification code */}
          {mode === 'superadmin-otp' && (
            <>
              <h1 className={styles.loginTitle}>Enter the code we emailed you</h1>
              <p className={styles.loginIntro}>
                We sent a 6-digit code to <strong>{maskedEmail || email}</strong>.
              </p>
            </>
          )}

          {error && (
            <div className={styles.loginError} role="alert">
              {error}
            </div>
          )}

          {successMsg && (
            <div className={styles.loginSuccess} role="status">
              {successMsg}
            </div>
          )}

          {mode === 'signin' && (
            <form onSubmit={handleSignIn} className={styles.loginForm}>
              <div className={styles.loginField}>
                <label htmlFor="crm-email" className={styles.loginLabel}>
                  Work email
                </label>
                <input
                  id="crm-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="name@binaryvidya.com"
                  autoComplete="email"
                  autoFocus
                  required
                  className={styles.loginInput}
                />
              </div>

              <div className={styles.loginField}>
                <div className={styles.loginLabelRow}>
                  <label htmlFor="crm-password" className={styles.loginLabel}>
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsForgotModalOpen(true)}
                    className={styles.loginTextBtn}
                  >
                    Forgot password?
                  </button>
                </div>
                <div className={styles.loginInputWrap}>
                  <input
                    id="crm-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    autoComplete="current-password"
                    required
                    className={`${styles.loginInput} ${styles.loginInputWithToggle}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className={styles.loginEyeBtn}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`${styles.primaryBtn} ${styles.loginSubmit}`}
              >
                {submitting ? 'Signing in...' : 'Sign in'}
              </button>
            </form>
          )}

          {mode === 'first-login-change-password' && (
            <form onSubmit={handleChangeFirstPassword} className={styles.loginForm}>
              <div className={styles.loginField}>
                <label htmlFor="crm-new-password" className={styles.loginLabel}>
                  New password
                </label>
                <div className={styles.loginInputWrap}>
                  <input
                    id="crm-new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="At least 6 characters"
                    autoComplete="new-password"
                    required
                    autoFocus
                    className={`${styles.loginInput} ${styles.loginInputWithToggle}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                    className={styles.loginEyeBtn}
                  >
                    {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className={styles.loginField}>
                <label htmlFor="crm-confirm-password" className={styles.loginLabel}>
                  Confirm new password
                </label>
                <input
                  id="crm-confirm-password"
                  type={showNewPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (error) setError('');
                  }}
                  autoComplete="new-password"
                  required
                  className={styles.loginInput}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`${styles.primaryBtn} ${styles.loginSubmit}`}
              >
                {submitting ? 'Saving...' : 'Save password'}
              </button>
            </form>
          )}

          {mode === 'superadmin-otp' && (
            <form onSubmit={handleVerifySuperAdminOtp} className={styles.loginForm}>
              <div className={styles.otpRow}>
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpInputsRef.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    aria-label={`Digit ${idx + 1} of 6`}
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    autoFocus={idx === 0}
                    className={styles.otpInput}
                  />
                ))}
              </div>

              <button
                type="submit"
                disabled={submitting || !otpComplete}
                className={`${styles.primaryBtn} ${styles.loginSubmit}`}
              >
                {submitting ? 'Verifying...' : 'Verify and sign in'}
              </button>

              <div className={styles.loginLabelRow}>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError('');
                  }}
                  className={styles.loginTextBtn}
                >
                  Use a different account
                </button>
                {resendCooldown > 0 ? (
                  <span className={styles.otpResend}>Resend in {resendCooldown}s</span>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleResendSuperAdminOtp}
                    className={styles.loginTextBtn}
                  >
                    Resend code
                  </button>
                )}
              </div>
            </form>
          )}
        </div>

        <div className={styles.loginFooter}>
          <span>For Binary Vidya staff only.</span>
          <Link href="/" className={styles.loginBackLink}>
            Back to the website
          </Link>
        </div>
      </div>

      <ForgotPasswordModal
        isOpen={isForgotModalOpen}
        onClose={() => setIsForgotModalOpen(false)}
      />
    </div>
  );
}
