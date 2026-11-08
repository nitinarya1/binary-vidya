'use client';

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { GoogleLoginBtn } from './GoogleLoginBtn';
import { X, Eye, EyeOff } from 'lucide-react';
import m from './Modal.module.css';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: any) => void;
  title?: string;
  subtitle?: string;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  title = 'Sign in to enroll',
  subtitle = 'Sign in or create an account to continue to payment.',
}) => {
  const { login, verifySuperAdminOtp, registerUser, verifyRegistration } = useAuth();

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // OTP 2FA State
  const [isOtpStep, setIsOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [targetEmail, setTargetEmail] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  // The code step confirms either a sign-in or a new account's email.
  const [otpFor, setOtpFor] = useState<'login' | 'register'>('login');

  // Registration fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!identifier.trim() || !password.trim()) {
      setErrorMsg('Enter your email or phone and password.');
      return;
    }

    try {
      setLoading(true);
      const res = await login(identifier.trim(), password.trim());
      if (res.user) {
        onSuccess(res.user);
        onClose();
      } else if (res.requireOtp) {
        setOtpFor('login');
        setIsOtpStep(true);
        setTargetEmail(res.email || '');
        setMaskedEmail(res.maskedEmail || res.email || '');
        setErrorMsg(null);
      } else {
        setErrorMsg(res.message || 'We couldn\'t sign you in. Check your details and try again.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'That email or password didn\'t match. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanOtp = otpCode.trim();
    if (cleanOtp.length < 6) {
      setErrorMsg('Enter all 6 digits of your code.');
      return;
    }

    try {
      setLoading(true);
      const verified =
        otpFor === 'register'
          ? await verifyRegistration(targetEmail, cleanOtp, password.trim())
          : await verifySuperAdminOtp(targetEmail, cleanOtp);
      if (verified) {
        onSuccess(verified);
        onClose();
      } else {
        setErrorMsg('That code is invalid or expired. Try again.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'We couldn\'t verify that code. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setErrorMsg(null);
    try {
      setLoading(true);
      const res =
        otpFor === 'register'
          ? await registerUser(name.trim(), email.trim(), password.trim(), phone.trim())
          : await login(targetEmail || identifier, password);
      if (res.requireOtp) {
        setOtpCode('');
        setErrorMsg(null);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'We couldn\'t resend the code. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim() || !email.trim() || !password.trim()) {
      setErrorMsg('Enter your name, email and password.');
      return;
    }

    if (password.length < 8) {
      setErrorMsg('Use at least 8 characters for your password.');
      return;
    }

    try {
      setLoading(true);
      const res = await registerUser(name.trim(), email.trim(), password.trim(), phone.trim());
      if (res.requireOtp) {
        setOtpFor('register');
        setTargetEmail(res.email || email.trim().toLowerCase());
        setMaskedEmail(res.maskedEmail || res.email || '');
        setOtpCode('');
        setIsOtpStep(true);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'We couldn\'t create your account. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const switchTab = (next: 'login' | 'register') => {
    setTab(next);
    setErrorMsg(null);
  };

  const passwordToggle = (
    <button
      type="button"
      className={m.eyeBtn}
      onClick={() => setShowPassword(!showPassword)}
      aria-label={showPassword ? 'Hide password' : 'Show password'}
    >
      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  );

  return (
    <div className={m.overlay} onClick={onClose}>
      <div
        className={m.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={m.header}>
          <div>
            <h2 id="auth-modal-title" className={m.title}>
              {isOtpStep ? 'Check your email' : title}
            </h2>
            <p className={m.subtitle}>
              {isOtpStep ? (
                <>
                  Enter the 6-digit code we sent to <strong>{maskedEmail || targetEmail}</strong>.
                </>
              ) : (
                subtitle
              )}
            </p>
          </div>
          <button type="button" className={m.closeBtn} onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {!isOtpStep && (
          <div className={m.tabs} role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'login'}
              className={`${m.tabBtn} ${tab === 'login' ? m.tabBtnActive : ''}`}
              onClick={() => switchTab('login')}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'register'}
              className={`${m.tabBtn} ${tab === 'register' ? m.tabBtnActive : ''}`}
              onClick={() => switchTab('register')}
            >
              Create account
            </button>
          </div>
        )}

        <div className={m.body}>
          {errorMsg && (
            <div className={m.alert} role="alert">
              {errorMsg}
            </div>
          )}

          {isOtpStep ? (
            <form className={m.form} onSubmit={handleOtpSubmit}>
              <div className={m.field}>
                <label htmlFor="auth-otp" className={m.label}>
                  Code
                </label>
                <input
                  id="auth-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  maxLength={6}
                  autoFocus
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className={`${m.input} ${m.codeInput}`}
                />
              </div>

              <button className={m.submitBtn} type="submit" disabled={loading}>
                {loading ? 'Verifying…' : 'Verify code'}
              </button>

              <div className={m.row}>
                <button className={m.linkBtn} type="button" onClick={handleResendOtp} disabled={loading}>
                  Resend code
                </button>
                <button
                  className={`${m.linkBtn} ${m.mutedLink}`}
                  type="button"
                  onClick={() => {
                    setIsOtpStep(false);
                    setOtpCode('');
                    setErrorMsg(null);
                  }}
                >
                  Back to sign in
                </button>
              </div>
            </form>
          ) : tab === 'login' ? (
            <form className={m.form} onSubmit={handleLoginSubmit}>
              <div className={m.field}>
                <label htmlFor="auth-identifier" className={m.label}>
                  Email or mobile number
                </label>
                <input
                  id="auth-identifier"
                  type="text"
                  autoComplete="username"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@example.com or 9876543210"
                  className={m.input}
                />
              </div>

              <div className={m.field}>
                <label htmlFor="auth-password" className={m.label}>
                  Password
                </label>
                <div className={m.inputWrap}>
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${m.input} ${m.inputPassword}`}
                  />
                  {passwordToggle}
                </div>
              </div>

              <button className={m.submitBtn} type="submit" disabled={loading}>
                {loading ? 'Signing in…' : 'Sign in and pay'}
              </button>
            </form>
          ) : (
            <form className={m.form} onSubmit={handleRegisterSubmit}>
              <div className={m.field}>
                <label htmlFor="auth-name" className={m.label}>
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className={m.input}
                />
              </div>

              <div className={m.field}>
                <label htmlFor="auth-email" className={m.label}>
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className={m.input}
                />
              </div>

              <div className={m.field}>
                <label htmlFor="auth-phone" className={m.label}>
                  Phone number <span className={m.optional}>(optional)</span>
                </label>
                <input
                  id="auth-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className={m.input}
                />
              </div>

              <div className={m.field}>
                <label htmlFor="auth-new-password" className={m.label}>
                  Password
                </label>
                <div className={m.inputWrap}>
                  <input
                    id="auth-new-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className={`${m.input} ${m.inputPassword}`}
                  />
                  {passwordToggle}
                </div>
              </div>

              <button className={m.submitBtn} type="submit" disabled={loading}>
                {loading ? 'Creating account…' : 'Create account'}
              </button>
            </form>
          )}

          <div className={m.divider}>or</div>

          <GoogleLoginBtn
            onSuccess={(user) => {
              onSuccess(user);
              onClose();
            }}
            onError={(err) => setErrorMsg(err)}
          />
        </div>
      </div>
    </div>
  );
};
