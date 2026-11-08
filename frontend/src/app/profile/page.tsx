'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import styles from './profile.module.css';
import { compressAvatar, formatBytes } from '../../lib/imageCompressor';
import { ChevronRight } from 'lucide-react';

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
            <h1 className={styles.signedOutTitle}>Sign in to see your profile</h1>
            <p className={styles.signedOutText}>Your courses, certificates and personal details are kept here.</p>
            <Link href="/login" className={styles.primaryBtn}>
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
        <header className={styles.header}>
          <div className={styles.avatar}>
            {avatar ? <img src={avatar} alt={name || 'Profile photo'} /> : <span>{initials}</span>}
          </div>
          <div className={styles.identity}>
            <h1 className={styles.name}>{name || user.name || 'Your profile'}</h1>
            <p className={styles.email}>
              {user.email}
              {user.role === 'admin' && <span className={styles.roleTag}>Admin</span>}
            </p>
            <p className={styles.summary}>
              <Link href="/my-learning" className={styles.textLink}>
                {stats.enrolledCount} {stats.enrolledCount === 1 ? 'course' : 'courses'}, {stats.certificatesCount}{' '}
                {stats.certificatesCount === 1 ? 'certificate' : 'certificates'}
              </Link>
            </p>
          </div>
        </header>

        {successMessage && (
          <div className={`${styles.banner} ${styles.bannerSuccess}`} role="status">
            {successMessage}
          </div>
        )}
        {errorMessage && (
          <div className={`${styles.banner} ${styles.bannerError}`} role="alert">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSaveChanges} className={styles.form}>
          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>Photo</h2>
            <div className={styles.photoRow}>
              <div className={styles.photoActions}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png, image/jpeg, image/webp, image/gif"
                  onChange={handlePhotoSelect}
                  hidden
                />
                <button type="button" className={styles.secondaryBtn} onClick={() => fileInputRef.current?.click()}>
                  Upload photo
                </button>
                {avatar && (
                  <button type="button" className={styles.dangerLink} onClick={handleRemovePhoto}>
                    Remove
                  </button>
                )}
              </div>
              {compressionInfo && (
                <p className={styles.fieldHint}>
                  Resized from {compressionInfo.originalSize} to {compressionInfo.compressedSize}.
                </p>
              )}
              <p className={styles.fieldHint}>PNG, JPG, WebP or GIF. Or pick one of these:</p>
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
          </section>

          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>Personal details</h2>
            <div className={styles.fields}>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Full name</span>
                <input
                  className={styles.input}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="As it should appear on certificates"
                  autoComplete="name"
                />
                <span className={styles.fieldHint}>Printed on all your certificates.</span>
              </label>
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
                {dateOfBirth && <span className={styles.fieldHint}>{formatDatePreview(dateOfBirth)}</span>}
              </label>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Gender</span>
                <div className={styles.choices} role="radiogroup" aria-label="Gender">
                  {GENDERS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      role="radio"
                      aria-checked={gender === g.id}
                      className={`${styles.choice} ${gender === g.id ? styles.choiceActive : ''}`}
                      onClick={() => setGender(g.id as any)}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Email</span>
                <span className={styles.readonly}>{user.email}</span>
                <span className={styles.fieldHint}>Your sign-in email can&apos;t be changed here.</span>
              </div>
            </div>

            <div className={styles.saveBar}>
              <button type="submit" className={styles.primaryBtn} disabled={!isDirty || saveLoading}>
                {saveLoading ? 'Saving…' : 'Save changes'}
              </button>
              <button
                type="button"
                className={styles.textBtn}
                onClick={handleResetForm}
                disabled={!isDirty || saveLoading}
              >
                Discard changes
              </button>
            </div>
          </section>
        </form>

        <section className={styles.panel}>
          <h2 className={styles.panelTitle}>Account</h2>
          <ul className={styles.linkList}>
            <li>
              <Link href="/my-learning" className={styles.linkRow}>
                <span>My learning</span>
                <ChevronRight size={18} className={styles.chevron} />
              </Link>
            </li>
            <li>
              <Link href="/verify-certificate" className={styles.linkRow}>
                <span>Verify a certificate</span>
                <ChevronRight size={18} className={styles.chevron} />
              </Link>
            </li>
            <li>
              <button type="button" className={styles.signOutRow} onClick={() => setShowLogoutConfirm(true)}>
                Sign out
              </button>
            </li>
          </ul>
        </section>
      </div>

      {showLogoutConfirm && (
        <div className={styles.overlay} onClick={() => setShowLogoutConfirm(false)}>
          <div
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="signout-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="signout-title" className={styles.dialogTitle}>Sign out?</h2>
            <p className={styles.dialogText}>You can sign back in any time with your email or Google.</p>
            <div className={styles.dialogActions}>
              <button type="button" className={styles.secondaryBtn} onClick={() => setShowLogoutConfirm(false)}>
                Cancel
              </button>
              <button
                type="button"
                className={styles.dangerBtn}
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
