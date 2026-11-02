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
  title = 'Sign In to Complete Enrollment',
  subtitle = 'Sign in or create your account to proceed directly to payment.',
}) => {
  const { login, verifySuperAdminOtp, registerUser } = useAuth();

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // OTP 2FA State
  const [isOtpStep, setIsOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [targetEmail, setTargetEmail] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');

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
      setErrorMsg('Please enter both your email/phone and password.');
      return;
    }

    try {
      setLoading(true);
      const res = await login(identifier.trim(), password.trim());
      if (res.user) {
        onSuccess(res.user);
        onClose();
      } else if (res.requireOtp) {
        setIsOtpStep(true);
        setTargetEmail(res.email || '');
        setMaskedEmail(res.maskedEmail || res.email || '');
        setErrorMsg(null);
      } else {
        setErrorMsg(res.message || 'Login failed. Please check credentials.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanOtp = otpCode.trim();
    if (cleanOtp.length < 4) {
      setErrorMsg('Please enter the complete 4-digit code.');
      return;
    }

    try {
      setLoading(true);
      const verified = await verifySuperAdminOtp(targetEmail, cleanOtp);
      if (verified) {
        onSuccess(verified);
        onClose();
      } else {
        setErrorMsg('Invalid or expired verification code.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setErrorMsg(null);
    try {
      setLoading(true);
      const res = await login(targetEmail || identifier, password);
      if (res.requireOtp) {
        setOtpCode('');
        setErrorMsg(null);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to resend code');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim() || !email.trim() || !password.trim()) {
      setErrorMsg('Name, email, and password are required.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    try {
      setLoading(true);
      const newUser = await registerUser(name.trim(), email.trim(), password.trim(), phone.trim());
      if (newUser) {
        onSuccess(newUser);
        onClose();
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create account.');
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
        background: 'rgba(28, 25, 23, 0.68)',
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
          background: 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(24px) saturate(190%)',
          WebkitBackdropFilter: 'blur(24px) saturate(190%)',
          borderRadius: '24px',
          border: '1px solid rgba(255, 255, 255, 0.9)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(231, 229, 228, 0.6)',
          overflow: 'hidden',
          animation: 'authPop 0.2s ease-out',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid #f5f5f4',
            background: '#fafaf9',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 800, color: '#ea580c', textTransform: 'uppercase', marginBottom: '4px' }}>
              <ShieldCheck size={14} /> Quick Authentication
            </div>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#1c1917' }}>
              {title}
            </h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#78716c' }}>
              {subtitle}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: '#ffffff',
              border: '1px solid #e7e5e4',
              borderRadius: '8px',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#78716c',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Switcher */}
        {!isOtpStep && (
          <div style={{ display: 'flex', borderBottom: '1px solid #e7e5e4', background: '#fafaf9' }}>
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
                background: tab === 'login' ? '#ffffff' : 'transparent',
                fontWeight: 800,
                fontSize: '13px',
                color: tab === 'login' ? '#ea580c' : '#78716c',
                borderBottom: tab === 'login' ? '2px solid #ea580c' : 'none',
                cursor: 'pointer',
              }}
            >
              Sign In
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
                background: tab === 'register' ? '#ffffff' : 'transparent',
                fontWeight: 800,
                fontSize: '13px',
                color: tab === 'register' ? '#ea580c' : '#78716c',
                borderBottom: tab === 'register' ? '2px solid #ea580c' : 'none',
                cursor: 'pointer',
              }}
            >
              Create Free Account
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
                background: '#fef2f2',
                border: '1px solid #fecaca',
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
                <div style={{ width: '48px', height: '48px', margin: '0 auto 12px', borderRadius: '50%', background: '#fff7ed', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ea580c' }}>
                  <ShieldCheck size={28} />
                </div>
                <h4 style={{ margin: '0 0 6px', fontSize: '16px', fontWeight: 800, color: '#1c1917' }}>
                  Email Verification Code
                </h4>
                <p style={{ margin: 0, fontSize: '13px', color: '#78716c', lineHeight: 1.4 }}>
                  Enter the 4-digit code sent to <strong style={{ color: '#1c1917' }}>{maskedEmail || targetEmail}</strong>
                </p>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <input
                  type="text"
                  required
                  maxLength={4}
                  autoFocus
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="• • • •"
                  style={{
                    width: '100%',
                    padding: '12px',
                    fontSize: '24px',
                    fontWeight: 800,
                    textAlign: 'center',
                    letterSpacing: '12px',
                    border: '2px solid #d6d3d1',
                    borderRadius: '12px',
                    outline: 'none',
                    color: '#1c1917',
                    background: '#fafaf9',
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '10px',
                  background: '#ea580c',
                  color: '#ffffff',
                  fontSize: '14px',
                  fontWeight: 700,
                  border: 'none',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 14px rgba(234, 88, 12, 0.25)',
                  marginBottom: '12px',
                }}
              >
                {loading ? 'Verifying...' : 'Verify & Continue'} <ArrowRight size={16} />
              </button>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading}
                  style={{ background: 'none', border: 'none', color: '#ea580c', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                >
                  Resend Code
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsOtpStep(false);
                    setOtpCode('');
                    setErrorMsg(null);
                  }}
                  style={{ background: 'none', border: 'none', color: '#78716c', cursor: 'pointer', padding: 0 }}
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          ) : tab === 'login' ? (
            <form onSubmit={handleLoginSubmit}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#44403c', marginBottom: '6px' }}>
                  Email or Mobile Number
                </label>
                <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid #d6d3d1', borderRadius: '10px', padding: '0 12px', background: '#fff' }}>
                  <Mail size={16} color="#a8a29e" />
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
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#44403c', marginBottom: '6px' }}>
                  Password
                </label>
                <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid #d6d3d1', borderRadius: '10px', padding: '0 12px', background: '#fff' }}>
                  <Lock size={16} color="#a8a29e" />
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
                    style={{ background: 'none', border: 'none', color: '#a8a29e', cursor: 'pointer', padding: 0 }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '10px',
                  background: '#ea580c',
                  color: '#ffffff',
                  fontSize: '14px',
                  fontWeight: 700,
                  border: 'none',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 14px rgba(234, 88, 12, 0.25)',
                }}
              >
                {loading ? 'Signing in...' : 'Sign In & Proceed to Pay'} <ArrowRight size={16} />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#44403c', marginBottom: '4px' }}>
                  Full Name *
                </label>
                <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid #d6d3d1', borderRadius: '10px', padding: '0 12px', background: '#fff' }}>
                  <UserIcon size={16} color="#a8a29e" />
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
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#44403c', marginBottom: '4px' }}>
                  Email Address *
                </label>
                <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid #d6d3d1', borderRadius: '10px', padding: '0 12px', background: '#fff' }}>
                  <Mail size={16} color="#a8a29e" />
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
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#44403c', marginBottom: '4px' }}>
                  Phone Number (Optional)
                </label>
                <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid #d6d3d1', borderRadius: '10px', padding: '0 12px', background: '#fff' }}>
                  <Phone size={16} color="#a8a29e" />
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
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#44403c', marginBottom: '4px' }}>
                  Password *
                </label>
                <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid #d6d3d1', borderRadius: '10px', padding: '0 12px', background: '#fff' }}>
                  <Lock size={16} color="#a8a29e" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    style={{ flex: 1, border: 'none', outline: 'none', padding: '9px 10px', fontSize: '13px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{ background: 'none', border: 'none', color: '#a8a29e', cursor: 'pointer', padding: 0 }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '10px',
                  background: '#ea580c',
                  color: '#ffffff',
                  fontSize: '14px',
                  fontWeight: 700,
                  border: 'none',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 14px rgba(234, 88, 12, 0.25)',
                }}
              >
                {loading ? 'Creating account...' : 'Create Account & Continue'} <ArrowRight size={16} />
              </button>
            </form>
          )}

          {/* Divider */}
          <div style={{ display: 'flex', alignItems: 'center', margin: '20px 0', gap: '10px' }}>
            <div style={{ flex: 1, height: '1px', background: '#e7e5e4' }} />
            <span style={{ fontSize: '12px', color: '#a8a29e', fontWeight: 600 }}>OR</span>
            <div style={{ flex: 1, height: '1px', background: '#e7e5e4' }} />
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
