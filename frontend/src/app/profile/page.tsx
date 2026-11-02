'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import styles from './profile.module.css';
import ui from '../../styles/ui.module.css';
import { compressAvatar, formatBytes } from '../../lib/imageCompressor';
import {
  Camera,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Award,
  ShieldCheck,
  LogOut,
  ChevronRight,
  Upload,
  Trash2,
  Mail,
} from 'lucide-react';

const PRESET_AVATARS = [
  'https://api.dicebear.com/7.x/bottts/svg?seed=Felix&backgroundColor=b6e3f4',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Aria&backgroundColor=ffdfbf',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Nitin&backgroundColor=d1d4f9',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Maya&backgroundColor=ffd5dc',
  'https://api.dicebear.com/7.x/identicon/svg?seed=BinaryCoder&backgroundColor=c0aede',
  'https://api.dicebear.com/7.x/shapes/svg?seed=CyberTech&backgroundColor=b6e3f4',
];

export default function UserProfilePage() {
  const router = useRouter();
  const { user, token, updateUser, logout, isLoading: authLoading } = useAuth();

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form states
  const [name, setName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other' | 'prefer-not-to-say' | ''>('');
  const [avatar, setAvatar] = useState('');
  const [phone, setPhone] = useState('');

  // Initial loaded baseline for Discard / Reset
  const [initialData, setInitialData] = useState<{
    name: string;
    dateOfBirth: string;
    gender: string;
    avatar: string;
    phone: string;
  } | null>(null);

  // Page metrics & loading
  const [pageLoading, setPageLoading] = useState(true);
  const [saveLoading, setSaveLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [compressionInfo, setCompressionInfo] = useState<{
    originalSize: string;
    compressedSize: string;
    ratio: number;
  } | null>(null);

  const [stats, setStats] = useState({
    enrolledCount: 0,
    certificatesCount: 0,
  });

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Fetch full profile data
  useEffect(() => {
    async function loadProfile() {
      if (!user?.email) {
        setPageLoading(false);
        return;
      }

      try {
        setPageLoading(true);
        const headers: any = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch(`/api/auth/profile?email=${encodeURIComponent(user.email)}`, {
          headers,
        });
        const data = await res.json();

        if (data.success && data.user) {
          const u = data.user;
          const loaded = {
            name: u.name || user.name || '',
            dateOfBirth: u.dateOfBirth || user.dateOfBirth || '',
            gender: u.gender || user.gender || '',
            avatar: u.avatar || user.avatar || '',
            phone: u.phone || user.phone || '',
          };
          setName(loaded.name);
          setDateOfBirth(loaded.dateOfBirth);
          setGender((loaded.gender as any) || '');
          setAvatar(loaded.avatar);
          setPhone(loaded.phone);
          setInitialData(loaded);

          if (data.stats) {
            setStats({
              enrolledCount: data.stats.enrolledCount || 0,
              certificatesCount: data.stats.certificatesCount || 0,
            });
          }
        } else {
          // Fallback to AuthContext user
          const loaded = {
            name: user.name || '',
            dateOfBirth: user.dateOfBirth || '',
            gender: (user.gender as any) || '',
            avatar: user.avatar || '',
            phone: user.phone || '',
          };
          setName(loaded.name);
          setDateOfBirth(loaded.dateOfBirth);
          setGender((loaded.gender as any) || '');
          setAvatar(loaded.avatar);
          setPhone(loaded.phone);
          setInitialData(loaded);
        }
      } catch (err) {
        console.error('Failed to load profile:', err);
      } finally {
        setPageLoading(false);
      }
    }

    if (!authLoading) {
      loadProfile();
    }
  }, [user, token, authLoading]);

  // Handle Photo Upload with Auto-Compression
  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setErrorMessage(null);
      const result = await compressAvatar(file);
      setAvatar(result.dataUrl);
      setCompressionInfo({
        originalSize: formatBytes(result.originalSize),
        compressedSize: formatBytes(result.compressedSize),
        ratio: result.reductionPercentage,
      });
    } catch (err: any) {
      setErrorMessage(err.message || 'We couldn\'t use that image. Try another one.');
    }
  };

  // Remove photo
  const handleRemovePhoto = () => {
    setAvatar('');
    setCompressionInfo(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Choose preset avatar
  const handleSelectPresetAvatar = (url: string) => {
    setAvatar(url);
    setCompressionInfo(null);
  };

  // Reset form to loaded baseline
  const handleResetForm = () => {
    if (!initialData) return;
    setName(initialData.name);
    setDateOfBirth(initialData.dateOfBirth);
    setGender((initialData.gender as any) || '');
    setAvatar(initialData.avatar);
    setPhone(initialData.phone);
    setCompressionInfo(null);
    setSuccessMessage(null);
    setErrorMessage(null);
  };

  // Save changes
  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMessage('Enter your full legal name.');
      return;
    }

    try {
      setSaveLoading(true);
      setErrorMessage(null);
      setSuccessMessage(null);

      const headers: any = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          email: user?.email,
          name: name.trim(),
          dateOfBirth: dateOfBirth.trim(),
          gender: gender,
          avatar: avatar,
          phone: phone.trim(),
        }),
      });

      const data = await res.json();

      if (data.success && data.user) {
        // Update baseline
        setInitialData({
          name: data.user.name,
          dateOfBirth: data.user.dateOfBirth,
          gender: data.user.gender,
          avatar: data.user.avatar,
          phone: data.user.phone,
        });

        // Update global AuthContext & localStorage
        updateUser({
          name: data.user.name,
          dateOfBirth: data.user.dateOfBirth,
          gender: data.user.gender,
          avatar: data.user.avatar,
          phone: data.user.phone,
        });

        setSuccessMessage('Profile saved. Your name will appear on all your certificates.');
        setTimeout(() => setSuccessMessage(null), 5000);
      } else {
        setErrorMessage(data.message || 'We couldn\'t save your profile. Try again.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Something went wrong while saving. Try again.');
    } finally {
      setSaveLoading(false);
    }
  };

  // Format date of birth helper
  const formatDatePreview = (dobStr: string) => {
    if (!dobStr) return '';
    try {
      const parts = dobStr.split('-');
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        return d.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
      }
    } catch (e) {}
    return dobStr;
  };

  const GENDERS = [
    { id: 'male', label: 'Male' },
    { id: 'female', label: 'Female' },
    { id: 'other', label: 'Other' },
    { id: 'prefer-not-to-say', label: 'Prefer not to say' },
  ];

  const isDirty =
    !!initialData &&
    (name !== initialData.name ||
      dateOfBirth !== (initialData.dateOfBirth || '') ||
      gender !== (initialData.gender || '') ||
      avatar !== (initialData.avatar || '') ||
      phone !== (initialData.phone || ''));

  const initials = (name || user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  if (authLoading || pageLoading) {
    return (
      <div className={styles.page}>
        <div className={styles.wrap}>
          <div className={`${styles.skeleton} ${styles.skeletonHeader}`} />
          <div className={`${styles.skeleton} ${styles.skeletonBlock}`} />
          <div className={`${styles.skeleton} ${styles.skeletonBlock}`} />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className={styles.page}>
        <div className={styles.wrap}>
          <div className={styles.signedOut}>
            <div className={styles.signedOutIcon}>
              <ShieldCheck size={28} />
            </div>
            <h1 className={styles.signedOutTitle}>Sign in to see your profile</h1>
            <p className={styles.signedOutText}>Your courses, certificates and personal details live here.</p>
            <Link href="/login" className={`${ui.btn} ${ui.primary} ${ui.lg}`}>
              Sign in
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        {/* ── Profile header ── */}
        <section className={styles.headerCard}>
          <div className={styles.avatarWrap}>
            <div className={styles.avatar}>
              {avatar ? <img src={avatar} alt={name || 'Profile photo'} /> : <span>{initials}</span>}
            </div>
            <button
              type="button"
              className={styles.avatarCamera}
              onClick={() => fileInputRef.current?.click()}
              aria-label="Change photo"
            >
              <Camera size={16} />
            </button>
          </div>
          <div className={styles.identity}>
            <h1 className={styles.name}>{name || user.name || 'Your profile'}</h1>
            <p className={styles.email}>
              <Mail size={14} /> {user.email}
            </p>
            <span className={styles.roleTag}>
              <ShieldCheck size={13} />
              {user.role === 'admin' ? 'Admin' : 'Verified student'}
            </span>
          </div>
          <div className={styles.stats}>
            <Link href="/my-learning" className={styles.stat}>
              <strong>{stats.enrolledCount}</strong>
              <span>Courses</span>
            </Link>
            <Link href="/my-learning" className={styles.stat}>
              <strong>{stats.certificatesCount}</strong>
              <span>Certificates</span>
            </Link>
          </div>
        </section>

        {/* ── Feedback ── */}
        {successMessage && (
          <div className={`${styles.banner} ${styles.bannerSuccess}`} role="status">
            <CheckCircle2 size={18} /> {successMessage}
          </div>
        )}
        {errorMessage && (
          <div className={`${styles.banner} ${styles.bannerError}`} role="alert">
            <AlertCircle size={18} /> {errorMessage}
          </div>
        )}

        <form onSubmit={handleSaveChanges} className={styles.form}>
          {/* ── Photo ── */}
          <h2 className={styles.groupTitle}>Photo</h2>
          <div className={styles.group}>
            <div className={styles.row}>
              <div className={styles.presets} role="radiogroup" aria-label="Choose an avatar">
                {PRESET_AVATARS.map((url) => (
                  <button
                    key={url}
                    type="button"
                    role="radio"
                    aria-checked={avatar === url}
                    className={`${styles.preset} ${avatar === url ? styles.presetActive : ''}`}
                    onClick={() => handleSelectPresetAvatar(url)}
                  >
                    <img src={url} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            </div>
            <div className={`${styles.row} ${styles.rowActions}`}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png, image/jpeg, image/webp, image/gif"
                onChange={handlePhotoSelect}
                hidden
              />
              <button type="button" className={`${ui.btn} ${ui.glass} ${ui.sm}`} onClick={() => fileInputRef.current?.click()}>
                <Upload size={15} /> Upload photo
              </button>
              {avatar && (
                <button type="button" className={`${ui.btn} ${ui.destructive} ${ui.sm}`} onClick={handleRemovePhoto}>
                  <Trash2 size={15} /> Remove
                </button>
              )}
              {compressionInfo && (
                <span className={styles.hint}>
                  Optimised {compressionInfo.originalSize} → {compressionInfo.compressedSize}
                </span>
              )}
            </div>
          </div>

          {/* ── Personal details ── */}
          <h2 className={styles.groupTitle}>Personal details</h2>
          <div className={styles.group}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Full name</span>
              <input
                className={styles.input}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="As it should appear on certificates"
                autoComplete="name"
              />
            </label>
            <p className={styles.fieldHint}>Shown on all your certificates.</p>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Phone</span>
              <input
                className={styles.input}
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Add a phone number"
                autoComplete="tel"
              />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Date of birth</span>
              <input
                className={styles.input}
                type="date"
                value={dateOfBirth}
                max={new Date().toISOString().split('T')[0]}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
            </label>
            {dateOfBirth && <p className={styles.fieldHint}>{formatDatePreview(dateOfBirth)}</p>}
            <div className={styles.field}>
              <span className={styles.fieldLabel}>Gender</span>
              <div className={styles.segmented} role="radiogroup" aria-label="Gender">
                {GENDERS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    role="radio"
                    aria-checked={gender === g.id}
                    className={`${ui.tab} ${gender === g.id ? ui.tabActive : ''}`}
                    onClick={() => setGender(g.id as any)}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ── Account ── */}
          <h2 className={styles.groupTitle}>Account</h2>
          <div className={styles.group}>
            <div className={styles.field}>
              <span className={styles.fieldLabel}>Email</span>
              <span className={styles.readonly}>{user.email}</span>
            </div>
          </div>

          {/* ── Save bar ── */}
          <div className={styles.saveBar}>
            <button
              type="button"
              className={`${ui.btn} ${ui.glass}`}
              onClick={handleResetForm}
              disabled={!isDirty || saveLoading}
            >
              Reset
            </button>
            <button type="submit" className={`${ui.btn} ${ui.primary}`} disabled={!isDirty || saveLoading}>
              {saveLoading ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>

        {/* ── Shortcuts ── */}
        <h2 className={styles.groupTitle}>Shortcuts</h2>
        <nav className={styles.group} aria-label="Shortcuts">
          <Link href="/my-learning" className={styles.linkRow}>
            <span className={styles.linkIcon}>
              <BookOpen size={17} />
            </span>
            <span className={styles.linkText}>My Learning</span>
            <span className={styles.linkMeta}>{stats.enrolledCount}</span>
            <ChevronRight size={18} className={styles.chevron} />
          </Link>
          <Link href="/verify-certificate" className={styles.linkRow}>
            <span className={`${styles.linkIcon} ${styles.linkIconAmber}`}>
              <Award size={17} />
            </span>
            <span className={styles.linkText}>Verify a certificate</span>
            <ChevronRight size={18} className={styles.chevron} />
          </Link>
        </nav>

        <div className={styles.group}>
          <button type="button" className={styles.signOutRow} onClick={() => setShowLogoutConfirm(true)}>
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </div>

      {/* ── Sign-out confirmation (iOS sheet) ── */}
      {showLogoutConfirm && (
        <div className={styles.sheetOverlay} onClick={() => setShowLogoutConfirm(false)}>
          <div
            className={styles.sheet}
            role="dialog"
            aria-modal="true"
            aria-labelledby="signout-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="signout-title" className={styles.sheetTitle}>Sign out?</h2>
            <p className={styles.sheetText}>You can sign back in any time with your email or Google.</p>
            <div className={styles.sheetActions}>
              <button type="button" className={`${ui.btn} ${ui.glass} ${ui.block}`} onClick={() => setShowLogoutConfirm(false)}>
                Cancel
              </button>
              <button
                type="button"
                className={`${ui.btn} ${ui.destructive} ${ui.block}`}
                onClick={() => {
                  setShowLogoutConfirm(false);
                  logout();
                  router.push('/login');
                }}
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
