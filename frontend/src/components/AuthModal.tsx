'use client';

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { GoogleLoginBtn } from './GoogleLoginBtn';
import {
  X,
  Lock,
  Mail,
  User as UserIcon,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import ui from '../styles/ui.module.css';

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

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(28, 25, 23, 0.32)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '460px',
          background: 'rgba(var(--surface-rgb), 0.86)',
          backdropFilter: 'blur(30px) saturate(180%)',
          WebkitBackdropFilter: 'blur(30px) saturate(180%)',
          borderRadius: '28px',
          border: 'none',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 0 0 0.5px rgba(28, 25, 23, 0.08), 0 30px 60px -24px rgba(28, 25, 23, 0.35)',
          overflow: 'hidden',
          animation: 'authPop 0.2s ease-out',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '0.5px solid rgba(28, 25, 23, 0.1)',
            background: 'transparent',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 800, color: '#ea580c', textTransform: 'uppercase', marginBottom: '4px' }}>
              <ShieldCheck size={14} /> Secure sign-in
            </div>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--text-main)' }}>
              {title}
            </h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
              {subtitle}
            </p>
          </div>
          <button
            className={`${ui.btn} ${ui.icon}`}
            onClick={onClose}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Switcher */}
        {!isOtpStep && (
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border-light)', background: 'var(--bg-soft)' }}>
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setErrorMsg(null);
              }}
              style={{
                flex: 1,
                padding: '12px',
                border: 'none',
                background: tab === 'login' ? 'var(--bg-card)' : 'transparent',
                fontWeight: 800,
                fontSize: '13px',
                color: tab === 'login' ? '#ea580c' : 'var(--text-muted)',
                borderBottom: tab === 'login' ? '2px solid #ea580c' : 'none',
                cursor: 'pointer',
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setErrorMsg(null);
              }}
              style={{
                flex: 1,
                padding: '12px',
                border: 'none',
                background: tab === 'register' ? 'var(--bg-card)' : 'transparent',
                fontWeight: 800,
                fontSize: '13px',
                color: tab === 'register' ? '#ea580c' : 'var(--text-muted)',
                borderBottom: tab === 'register' ? '2px solid #ea580c' : 'none',
                cursor: 'pointer',
              }}
            >
              Create account
            </button>
          </div>
        )}

        {/* Body */}
        <div style={{ padding: '24px' }}>
          {errorMsg && (
            <div
              style={{
                marginBottom: '16px',
                padding: '10px 14px',
                borderRadius: '10px',
                background: 'var(--error-light)',
                border: '1px solid var(--error-border)',
                color: '#dc2626',
                fontSize: '12px',
                fontWeight: 600,
              }}
            >
              {errorMsg}
            </div>
          )}

          {isOtpStep ? (
            <form onSubmit={handleOtpSubmit}>
              <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                <div style={{ width: '48px', height: '48px', margin: '0 auto 12px', borderRadius: '50%', background: 'var(--bg-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ea580c' }}>
                  <ShieldCheck size={28} />
                </div>
                <h4 style={{ margin: '0 0 6px', fontSize: '16px', fontWeight: 800, color: 'var(--text-main)' }}>
                  Check your email
                </h4>
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                  Enter the 6-digit code sent to <strong style={{ color: 'var(--text-main)' }}>{maskedEmail || targetEmail}</strong>
                </p>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <input
                  type="text"
                  required
                  maxLength={6}
                  autoFocus
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                  style={{
                    width: '100%',
                    padding: '12px',
                    fontSize: '24px',
                    fontWeight: 800,
                    textAlign: 'center',
                    letterSpacing: '12px',
                    border: '2px solid var(--border-strong)',
                    borderRadius: '12px',
                    outline: 'none',
                    color: 'var(--text-main)',
                    background: 'var(--bg-soft)',
                  }}
                />
              </div>

              <button
            className={`${ui.btn} ${ui.primary} ${ui.lg} ${ui.block}`}
                type="submit"
                disabled={loading}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '12px' }}
              >
                {loading ? 'Verifying…' : 'Verify code'} <ArrowRight size={16} />
              </button>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                <button
            className={`${ui.btn} ${ui.plain}`}
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading}
                  
                >
                  Resend code
                </button>
                <button
            className={`${ui.btn} ${ui.plain}`}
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
            <form onSubmit={handleLoginSubmit}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Email or mobile number
                </label>
                <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid var(--border-strong)', borderRadius: '10px', padding: '0 12px', background: 'var(--bg-card)' }}>
                  <Mail size={16} color="var(--text-light)" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="name@example.com or 9876543210"
                    style={{ flex: 1, border: 'none', outline: 'none', padding: '10px 10px', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Password
                </label>
                <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid var(--border-strong)', borderRadius: '10px', padding: '0 12px', background: 'var(--bg-card)' }}>
                  <Lock size={16} color="var(--text-light)" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    style={{ flex: 1, border: 'none', outline: 'none', padding: '10px 10px', fontSize: '13px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{ background: 'none', border: 'none', color: 'var(--text-light)', cursor: 'pointer', padding: 0 }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
            className={`${ui.btn} ${ui.primary} ${ui.lg} ${ui.block}`}
                type="submit"
                disabled={loading}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
              >
                {loading ? 'Signing in…' : 'Sign in and pay'} <ArrowRight size={16} />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Full name *
                </label>
                <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid var(--border-strong)', borderRadius: '10px', padding: '0 12px', background: 'var(--bg-card)' }}>
                  <UserIcon size={16} color="var(--text-light)" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                    style={{ flex: 1, border: 'none', outline: 'none', padding: '9px 10px', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Email *
                </label>
                <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid var(--border-strong)', borderRadius: '10px', padding: '0 12px', background: 'var(--bg-card)' }}>
                  <Mail size={16} color="var(--text-light)" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    style={{ flex: 1, border: 'none', outline: 'none', padding: '9px 10px', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Phone number (optional)
                </label>
                <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid var(--border-strong)', borderRadius: '10px', padding: '0 12px', background: 'var(--bg-card)' }}>
                  <Phone size={16} color="var(--text-light)" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    style={{ flex: 1, border: 'none', outline: 'none', padding: '9px 10px', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Password *
                </label>
                <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid var(--border-strong)', borderRadius: '10px', padding: '0 12px', background: 'var(--bg-card)' }}>
                  <Lock size={16} color="var(--text-light)" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    style={{ flex: 1, border: 'none', outline: 'none', padding: '9px 10px', fontSize: '13px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{ background: 'none', border: 'none', color: 'var(--text-light)', cursor: 'pointer', padding: 0 }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
            className={`${ui.btn} ${ui.primary} ${ui.lg} ${ui.block}`}
                type="submit"
                disabled={loading}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
              >
                {loading ? 'Creating account…' : 'Create account'} <ArrowRight size={16} />
              </button>
            </form>
          )}

          {/* Divider */}
          <div style={{ display: 'flex', alignItems: 'center', margin: '20px 0', gap: '10px' }}>
            <div style={{ flex: 1, height: '1px', background: 'var(--bg-muted)' }} />
            <span style={{ fontSize: '12px', color: 'var(--text-light)', fontWeight: 600 }}>or</span>
            <div style={{ flex: 1, height: '1px', background: 'var(--bg-muted)' }} />
          </div>

          {/* Google Sign-in */}
          <div>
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
    </div>
  );
};
