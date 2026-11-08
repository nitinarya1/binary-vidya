'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import styles from './login.module.css';
import { useAuth } from '../../context/AuthContext';
import { GoogleLoginBtn, isGoogleConfigured } from '../../components/GoogleLoginBtn';
import { ForgotPasswordModal } from '../../components/ForgotPasswordModal';
import { isSuperAdminEmail } from '../../lib/auth-helpers';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';

const MIN_PASSWORD = 8;

// Where to go after sign-in. Only same-site paths are accepted, so a crafted
// ?next=https://evil.example link can't bounce people off the site.
function safeNextPath(): string | null {
  if (typeof window === 'undefined') return null;
  const next = new URLSearchParams(window.location.search).get('next');
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return null;
  return next;
}

const isStaff = (u: any) =>
  Boolean(
    u &&
      (isSuperAdminEmail(u.email) ||
        u.role === 'admin' ||
        u.isTeamMember ||
        u.department ||
        u.permissions?.manageCourses ||
        u.permissions?.manageTraining ||
        u.permissions?.manageCareers ||
        u.permissions?.manageTeam ||
        u.permissions?.viewAnalytics ||
        u.permissions?.manageCertificates)
  );

const destinationFor = (u: any) => (isStaff(u) ? '/super-admin' : safeNextPath() || '/my-learning');

type AuthMode = 'signin' | 'register' | 'superadmin-otp' | 'first-login-change-password';

export default function LoginPage() {
  const router = useRouter();
  const { login, verifySuperAdminOtp, changeFirstPassword, registerUser, verifyRegistration, user, isLoading } = useAuth();

  // Mode: Sign In, Register, or 2FA OTP
  const [mode, setMode] = useState<AuthMode>('signin');
  const [showPassword, setShowPassword] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // First Login Force Change Password State
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Status & Feedback
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);

  // Super Admin 2FA State
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [maskedEmail, setMaskedEmail] = useState<string>('');
  // The code screen serves both sign-in (2-step login) and sign-up (confirm your email).
  const [codeFor, setCodeFor] = useState<'signin' | 'register'>('signin');
  const otpInputsRef = useRef<(HTMLInputElement | null)[]>([]);

  // Countdown timer for 2FA resend
  useEffect(() => {
    let interval: any;
    if (resendCooldown > 0) {
      interval = setInterval(() => setResendCooldown((prev) => prev - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [resendCooldown]);

  // Auto-redirect if already logged in
  useEffect(() => {
    if (!isLoading && user) {
      if (user.mustChangePassword) {
        setMode('first-login-change-password');
        return;
      }
      router.replace(destinationFor(user));
    }
  }, [isLoading, user, router]);

  // =========================================================================
  // 1. Handle Sign In
  // =========================================================================
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const loginId = email.trim();
    if (!loginId) {
      setErrorMsg('Enter your email or mobile number.');
      return;
    }

    if (!password) {
      setErrorMsg('Enter your password.');
      return;
    }

    try {
      setLoading(true);
      const result = await login(loginId, password);

      // Super Admin 2FA requirement
      if (result.requireOtp) {
        if (result.email) setEmail(result.email);
        if (result.maskedEmail) setMaskedEmail(result.maskedEmail);
        setSuccessMsg(result.message || 'We sent a 6-digit code to your email.');
        setCodeFor('signin');
        setMode('superadmin-otp');
        setOtpDigits(['', '', '', '', '', '']);
        setResendCooldown(20);
        setTimeout(() => otpInputsRef.current[0]?.focus(), 100);
        return;
      }

      if (result.user) {
        setSuccessMsg('Signed in. Taking you there…');
        router.replace(destinationFor(result.user));
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'That email or password didn\'t match. Try again.');
    } finally {
      setLoading(false);
    }
  };

  // =========================================================================
  // 2. Handle Register New Account
  // =========================================================================
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!name.trim()) {
      setErrorMsg('Enter your full name.');
      return;
    }

    const rawPhone = phone.replace(/\D/g, '');
    if (!rawPhone || rawPhone.length < 10) {
      setErrorMsg('Enter a valid 10-digit mobile number.');
      return;
    }

    if (!email.trim() || !password) {
      setErrorMsg('Enter a valid email and password.');
      return;
    }

    if (password.length < MIN_PASSWORD) {
      setErrorMsg(`Use at least ${MIN_PASSWORD} characters for your password.`);
      return;
    }

    try {
      setLoading(true);
      const fullPhone = `${countryCode}${rawPhone}`;
      const res = await registerUser(name.trim(), email.trim(), password, fullPhone);
      if (res.requireOtp) {
        if (res.email) setEmail(res.email);
        setMaskedEmail(res.maskedEmail || '');
        setCodeFor('register');
        setMode('superadmin-otp');
        setOtpDigits(['', '', '', '', '', '']);
        setResendCooldown(60);
        setTimeout(() => otpInputsRef.current[0]?.focus(), 100);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'We couldn\'t create your account. This email or phone may already be registered.');
    } finally {
      setLoading(false);
    }
  };

  // =========================================================================
  // 3. Handle Super Admin 2FA OTP
  // =========================================================================
  const handleOtpDigitChange = (index: number, val: string) => {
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

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  const handleSuperAdminOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const fullOtp = otpDigits.join('');
    if (fullOtp.length < 6) {
      setErrorMsg('Enter all 6 digits of your code.');
      return;
    }

    try {
      setLoading(true);
      const verified =
        codeFor === 'register'
          ? await verifyRegistration(email, fullOtp, password)
          : await verifySuperAdminOtp(email, fullOtp);
      if (verified) {
        if (verified.mustChangePassword) {
          setSuccessMsg('Verified. Now choose a new password.');
          setMode('first-login-change-password');
          setNewPassword('');
          setConfirmPassword('');
          return;
        }

        setSuccessMsg('Verified. Taking you there…');
        router.replace(destinationFor(verified));
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'That code is invalid or expired. Try again.');
    } finally {
      setLoading(false);
    }
  };

  // =========================================================================
  // 3.1 Handle First Login Change Password
  // =========================================================================
  const handleChangeFirstPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!newPassword || newPassword.length < MIN_PASSWORD) {
      setErrorMsg(`Use at least ${MIN_PASSWORD} characters for your new password.`);
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords don\'t match. Try again.');
      return;
    }

    try {
      setLoading(true);
      const success = await changeFirstPassword(newPassword);
      if (success) {
        setSuccessMsg('Password saved. Opening your dashboard…');
        setTimeout(() => router.push('/super-admin'), 400);
      } else {
        setErrorMsg('We couldn\'t save your password. Try again.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Something went wrong. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendSuperAdminOtp = async () => {
    if (resendCooldown > 0 || loading) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      setLoading(true);
      const rawPhone = phone.replace(/\D/g, '');
      const res =
        codeFor === 'register'
          ? await registerUser(name.trim(), email, password, rawPhone ? `${countryCode}${rawPhone}` : undefined)
          : await login(email, password);
      if (res.requireOtp) {
        setSuccessMsg('We sent a new 6-digit code to your email.');
        setResendCooldown(codeFor === 'register' ? 60 : 20);
        setOtpDigits(['', '', '', '', '', '']);
        setTimeout(() => otpInputsRef.current[0]?.focus(), 100);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'We couldn\'t resend the code. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMsg(null);
    setSuccessMsg(null);
    setShowPassword(false);
  };

  const passwordToggle = (shown: boolean, toggle: () => void) => (
    <button
      type="button"
      onClick={toggle}
      className={styles.eyeToggleBtn}
      aria-label={shown ? 'Hide password' : 'Show password'}
    >
      {shown ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  );

  const isAuthForm = mode === 'signin' || mode === 'register';

  return (
    <main className={styles.pageContainer}>
      <div className={styles.authCard}>
        {isAuthForm && (
          <header className={styles.brandHeader}>
            <h1 className={styles.cardTitle}>{mode === 'signin' ? 'Sign in' : 'Create your account'}</h1>
            <p className={styles.cardSubtitle}>
              {mode === 'signin'
                ? 'Pick up your classes, recordings and certificates.'
                : 'It takes a minute. You can enrol in a program right after.'}
            </p>
          </header>
        )}

        {errorMsg && (
          <p className={styles.errorAlert} role="alert">
            {errorMsg}
          </p>
        )}
        {successMsg && (
          <p className={styles.successAlert} role="status">
            {successMsg}
          </p>
        )}

        {/* ============================ SIGN IN ============================ */}
        {mode === 'signin' && (
          <form onSubmit={handleSignIn} className={styles.form} noValidate>
            <div className={styles.formGroup}>
              <label htmlFor="login-id" className={styles.label}>
                Email or mobile number
              </label>
              <input
                id="login-id"
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={styles.input}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
              />
            </div>

            <div className={styles.formGroup}>
              <div className={styles.labelRow}>
                <label htmlFor="login-password" className={styles.label}>
                  Password
                </label>
                <button type="button" onClick={() => setIsForgotModalOpen(true)} className={styles.forgotBtn}>
                  Forgot password?
                </button>
              </div>
              <div className={styles.inputWrapper}>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${styles.input} ${styles.inputPassword}`}
                  autoComplete="current-password"
                />
                {passwordToggle(showPassword, () => setShowPassword(!showPassword))}
              </div>
            </div>

            <button type="submit" disabled={loading} className={styles.submitBtn}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>

            {isGoogleConfigured && (
              <>
                <div className={styles.divider}>
                  <span>or</span>
                </div>
                <GoogleLoginBtn
                  onSuccess={(authUser) => router.replace(destinationFor(authUser))}
                  onError={(err) => setErrorMsg(err)}
                />
              </>
            )}

            <p className={styles.switchRow}>
              New to Binary Vidya?{' '}
              <button type="button" onClick={() => switchMode('register')} className={styles.switchBtn}>
                Create an account
              </button>
            </p>
          </form>
        )}

        {/* ============================ REGISTER ============================ */}
        {mode === 'register' && (
          <form onSubmit={handleRegister} className={styles.form} noValidate>
            <div className={styles.formGroup}>
              <label htmlFor="reg-name" className={styles.label}>
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={styles.input}
                autoComplete="name"
                autoFocus
              />
              <span className={styles.hint}>As you want it printed on your certificate.</span>
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="reg-email" className={styles.label}>
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={styles.input}
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="reg-phone" className={styles.label}>
                Mobile number
              </label>
              <div className={styles.phoneRow}>
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className={styles.countryCodeSelect}
                  aria-label="Country code"
                >
                  <option value="+91">+91</option>
                  <option value="+1">+1</option>
                  <option value="+44">+44</option>
                  <option value="+971">+971</option>
                </select>
                <input
                  id="reg-phone"
                  type="tel"
                  inputMode="numeric"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, ''))}
                  maxLength={10}
                  className={styles.input}
                  autoComplete="tel-national"
                />
              </div>
              <span className={styles.hint}>We send class reminders on WhatsApp.</span>
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="reg-password" className={styles.label}>
                Password
              </label>
              <div className={styles.inputWrapper}>
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={MIN_PASSWORD}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${styles.input} ${styles.inputPassword}`}
                  autoComplete="new-password"
                />
                {passwordToggle(showPassword, () => setShowPassword(!showPassword))}
              </div>
              <span className={styles.hint}>At least {MIN_PASSWORD} characters.</span>
            </div>

            <button type="submit" disabled={loading} className={styles.submitBtn}>
              {loading ? 'Creating account…' : 'Create account'}
            </button>

            {isGoogleConfigured && (
              <>
                <div className={styles.divider}>
                  <span>or</span>
                </div>
                <GoogleLoginBtn
                  onSuccess={(authUser) => router.replace(destinationFor(authUser))}
                  onError={(err) => setErrorMsg(err)}
                />
              </>
            )}

            <p className={styles.switchRow}>
              Already have an account?{' '}
              <button type="button" onClick={() => switchMode('signin')} className={styles.switchBtn}>
                Sign in
              </button>
            </p>
          </form>
        )}

        {/* ======================= ADMIN 2-STEP CODE ======================= */}
        {mode === 'superadmin-otp' && (
          <form onSubmit={handleSuperAdminOtpSubmit} className={styles.form}>
            <header className={styles.brandHeader}>
              <h1 className={styles.cardTitle}>{codeFor === 'register' ? 'Confirm your email' : 'Enter your code'}</h1>
              <p className={styles.cardSubtitle}>
                We sent a 6-digit code to <strong>{maskedEmail || email}</strong>.
                {codeFor === 'register' && ' Your account is created once you enter it.'}
              </p>
            </header>

            <div className={styles.otpInputsGroup}>
              {otpDigits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    otpInputsRef.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  aria-label={`Digit ${index + 1}`}
                  maxLength={6}
                  value={digit}
                  onChange={(e) => handleOtpDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(index, e)}
                  className={styles.otpInputBox}
                  autoFocus={index === 0}
                />
              ))}
            </div>

            <button type="submit" disabled={loading} className={styles.submitBtn}>
              {loading ? 'Checking…' : 'Verify'}
            </button>

            <div className={styles.resendRow}>
              <button type="button" onClick={() => switchMode(codeFor)} className={styles.backToSignInBtn}>
                <ArrowLeft size={14} /> Back
              </button>
              <button
                type="button"
                disabled={resendCooldown > 0 || loading}
                onClick={handleResendSuperAdminOtp}
                className={styles.resendBtn}
              >
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
              </button>
            </div>
          </form>
        )}

        {/* ==================== FIRST LOGIN: NEW PASSWORD ==================== */}
        {mode === 'first-login-change-password' && (
          <form onSubmit={handleChangeFirstPassword} className={styles.form}>
            <header className={styles.brandHeader}>
              <h1 className={styles.cardTitle}>Choose a new password</h1>
              <p className={styles.cardSubtitle}>
                You signed in with a temporary password. Set your own before continuing.
              </p>
            </header>

            <div className={styles.formGroup}>
              <label htmlFor="new-password" className={styles.label}>
                New password
              </label>
              <div className={styles.inputWrapper}>
                <input
                  id="new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  minLength={MIN_PASSWORD}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={`${styles.input} ${styles.inputPassword}`}
                  autoComplete="new-password"
                  autoFocus
                />
                {passwordToggle(showNewPassword, () => setShowNewPassword(!showNewPassword))}
              </div>
              <span className={styles.hint}>At least {MIN_PASSWORD} characters.</span>
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="confirm-password" className={styles.label}>
                Confirm password
              </label>
              <input
                id="confirm-password"
                type={showNewPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={styles.input}
                autoComplete="new-password"
              />
            </div>

            <button type="submit" disabled={loading} className={styles.submitBtn}>
              {loading ? 'Saving…' : 'Save password'}
            </button>
          </form>
        )}
      </div>

      {isAuthForm && (
        <p className={styles.legal}>
          Trouble signing in? Email <a href="mailto:support@binaryvidya.com">support@binaryvidya.com</a>
        </p>
      )}

      <ForgotPasswordModal
        isOpen={isForgotModalOpen}
        onClose={() => setIsForgotModalOpen(false)}
        initialEmail={email}
      />
    </main>
  );
}
