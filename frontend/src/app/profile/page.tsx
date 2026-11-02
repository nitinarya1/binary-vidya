'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import styles from './profile.module.css';
import Navbar from '../../components/Navbar';
import { compressAvatar, formatBytes } from '../../lib/imageCompressor';
import {
  User as UserIcon,
  Mail,
  Calendar,
  Camera,
  Upload,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Save,
  RotateCcw,
  BookOpen,
  Award,
  ShieldCheck,
  Sparkles,
  LogOut,
  ChevronRight,
  ArrowRight,
  Phone,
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

  return (
    <div className={styles.container}>

      {/* Hero Header */}
      <header className={styles.heroSection}>
        <div className={styles.heroContent}>
          <div className={styles.badge}>
            <Sparkles size={13} /> Your account
          </div>
          <h1 className={styles.heroTitle}>Your profile</h1>
          <p className={styles.heroSubtitle}>
            Update your name, photo and personal details. Your name appears on your course certificates.
          </p>
        </div>
      </header>

      {/* Main Content Body */}
      {authLoading || pageLoading ? (
        <div style={{ padding: '80px 24px', textAlign: 'center', color: '#78716c' }}>
          Loading your profile…
        </div>
      ) : !user ? (
        <div style={{ maxWidth: '600px', margin: '60px auto', textAlign: 'center', padding: '40px 24px' }}>
          <UserIcon size={54} color="#a8a29e" style={{ marginBottom: '16px' }} />
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#1c1917' }}>Sign in to see your profile</h2>
          <p style={{ color: '#78716c', fontSize: '14px', marginBottom: '24px' }}>
            Sign in to your Binary Vidya account to manage your photo, name and personal details.
          </p>
          <Link
            href="/login"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: '#ea580c',
              color: '#fff',
              padding: '12px 24px',
              borderRadius: '10px',
              textDecoration: 'none',
              fontWeight: 700,
            }}
          >
            Sign in <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <main className={styles.mainLayout}>
          <div className={styles.profileGrid}>
            {/* Left Sidebar: Profile Summary & Stats */}
            <aside className={styles.sidebarCard}>
              <div className={styles.largeAvatarContainer}>
                {avatar ? (
                  <img src={avatar} alt={name || 'Profile photo'} className={styles.largeAvatar} />
                ) : (
                  <div className={styles.largeAvatar}>
                    {name ? name.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <button
                  type="button"
                  className={styles.cameraBadge}
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload profile photo"
                >
                  <Camera size={16} />
                </button>
              </div>

              <h2 className={styles.profileDisplayName}>{name || 'Engineer'}</h2>
              <div className={styles.profileEmail}>{user.email}</div>

              <div
                className={`${styles.roleTag} ${
                  user.role === 'admin' ? styles.roleTagAdmin : styles.roleTagStudent
                }`}
              >
                <img
                  src="/images/binary-vidya-icon-192.png?v=4"
                  alt="BV"
                  style={{ width: '16px', height: '16px', objectFit: 'contain' }}
                />
                {user.role === 'admin' ? 'Super admin' : 'Verified student'}
              </div>

              <div className={styles.statsRow}>
                <div className={styles.statItem}>
                  <div className={styles.statNum}>{stats.enrolledCount}</div>
                  <div className={styles.statLabel}>Courses</div>
                </div>
                <div className={styles.statItem}>
                  <div className={styles.statNum}>{stats.certificatesCount}</div>
                  <div className={styles.statLabel}>Certificates</div>
                </div>
              </div>

              <div className={styles.infoBox}>
                <Award size={18} color="#ea580c" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong>Good to know:</strong> The name you save here appears on all your downloadable certificates.
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowLogoutConfirm(true)}
                className={styles.profileLogoutBtn}
                id="profile-logout-btn"
              >
                <LogOut size={16} /> Sign out
              </button>
            </aside>

            {/* Right Main Form: Edit Profile */}
            <section className={styles.formCard}>
              {successMessage && (
                <div className={styles.alertSuccess}>
                  <CheckCircle2 size={18} />
                  <span>{successMessage}</span>
                </div>
              )}

              {errorMessage && (
                <div className={styles.alertError}>
                  <AlertCircle size={18} />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSaveChanges}>
                {/* 1. Profile Photo Section */}
                <div className={styles.formSection}>
                  <div className={styles.sectionHeader}>
                    <Camera size={18} color="#ea580c" />
                    <h3 className={styles.sectionTitle}>Profile photo</h3>
                  </div>

                  <div className={styles.avatarControlRow}>
                    {avatar ? (
                      <img src={avatar} alt="Profile photo preview" className={styles.previewThumb} />
                    ) : (
                      <div
                        className={styles.previewThumb}
                        style={{
                          background: '#fff7ed',
                          color: '#ea580c',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          fontSize: '24px',
                        }}
                      >
                        {name ? name.charAt(0).toUpperCase() : 'U'}
                      </div>
                    )}

                    <div className={styles.avatarActionBtns}>
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handlePhotoSelect}
                        accept="image/png, image/jpeg, image/webp, image/gif"
                        style={{ display: 'none' }}
                      />

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className={styles.uploadPhotoBtn}
                      >
                        <Upload size={14} /> Upload photo
                      </button>

                      {avatar && (
                        <button
                          type="button"
                          onClick={handleRemovePhoto}
                          className={styles.removePhotoBtn}
                          title="Remove photo"
                        >
                          <Trash2 size={14} /> Remove
                        </button>
                      )}

                      {compressionInfo && (
                        <div className={styles.compressionBadge}>
                          Compressed: {compressionInfo.originalSize} → {compressionInfo.compressedSize} ({compressionInfo.ratio}% smaller)
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className={styles.presetGalleryTitle}>Or pick an avatar</div>
                    <div className={styles.presetGrid}>
                      {PRESET_AVATARS.map((url, idx) => (
                        <div
                          key={idx}
                          onClick={() => handleSelectPresetAvatar(url)}
                          className={`${styles.presetItem} ${avatar === url ? styles.presetItemActive : ''}`}
                          title={`Avatar ${idx + 1}`}
                        >
                          <img src={url} alt={`Avatar ${idx + 1}`} />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 2. Personal Information Section */}
                <div className={styles.formSection}>
                  <div className={styles.sectionHeader}>
                    <UserIcon size={18} color="#ea580c" />
                    <h3 className={styles.sectionTitle}>Personal details</h3>
                  </div>

                  {/* Legal Name */}
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Full legal name *</label>
                    <div className={styles.inputWrapper}>
                      <UserIcon size={16} className={styles.inputIcon} />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Aditya Sharma"
                        className={styles.inputField}
                        required
                      />
                    </div>
                    <div className={styles.fieldHelper}>
                      Enter your name exactly as it should appear on your certificates.
                    </div>
                  </div>

                  {/* Date of Birth */}
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Date of birth</label>
                    <div className={styles.inputWrapper}>
                      <Calendar size={16} className={styles.inputIcon} />
                      <input
                        type="date"
                        value={dateOfBirth}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                        max={new Date().toISOString().split('T')[0]}
                        className={styles.inputField}
                      />
                    </div>
                    {dateOfBirth && (
                      <div className={styles.fieldHelper} style={{ color: '#ea580c', fontWeight: 600 }}>
                        Formatted: {formatDatePreview(dateOfBirth)}
                      </div>
                    )}
                  </div>

                  {/* Gender Selector */}
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Gender</label>
                    <div className={styles.genderGrid}>
                      {[
                        { id: 'male', label: 'Male', emoji: '👨' },
                        { id: 'female', label: 'Female', emoji: '👩' },
                        { id: 'other', label: 'Non-binary or other', emoji: '⚧️' },
                        { id: 'prefer-not-to-say', label: 'Prefer not to say', emoji: '🔒' },
                      ].map((item) => {
                        const isSelected = gender === item.id;
                        return (
                          <div
                            key={item.id}
                            className={`${styles.genderCard} ${isSelected ? styles.genderCardActive : ''}`}
                            onClick={() => setGender(item.id as any)}
                          >
                            <span className={styles.genderIcon}>{item.emoji}</span>
                            <span className={styles.genderLabel}>{item.label}</span>
                            {isSelected && (
                              <CheckCircle2 size={14} color="#ea580c" style={{ marginTop: '2px' }} />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 3. Account Information */}
                <div className={styles.formSection}>
                  <div className={styles.sectionHeader}>
                    <ShieldCheck size={18} color="#ea580c" />
                    <h3 className={styles.sectionTitle}>Account</h3>
                  </div>

                  {/* Email */}
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Email</label>
                    <div className={styles.inputWrapper}>
                      <Mail size={16} className={styles.inputIcon} />
                      <input
                        type="email"
                        value={user.email}
                        readOnly
                        className={`${styles.inputField} ${styles.inputFieldReadOnly}`}
                      />
                    </div>
                    <div className={styles.fieldHelper}>
                      This is your sign-in email. It&apos;s verified and can&apos;t be changed.
                    </div>
                  </div>

                  {/* Phone */}
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Mobile number (optional)</label>
                    <div className={styles.inputWrapper}>
                      <Phone size={16} className={styles.inputIcon} />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className={styles.inputField}
                      />
                    </div>
                    <div className={styles.fieldHelper}>
                      Used for security alerts and verification codes.
                    </div>
                  </div>
                </div>

                {/* Form Actions */}
                <div className={styles.formActions}>
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className={styles.cancelBtn}
                    disabled={saveLoading}
                  >
                    <RotateCcw size={14} style={{ display: 'inline', marginRight: '6px' }} />
                    Reset
                  </button>

                  <button
                    type="submit"
                    className={styles.saveBtn}
                    disabled={saveLoading}
                  >
                    {saveLoading ? (
                      'Saving…'
                    ) : (
                      <>
                        <Save size={16} /> Save changes
                      </>
                    )}
                  </button>
                </div>
              </form>
            </section>
          </div>
        </main>
      )}

      {/* Confirmation Modal Before Logout */}
      {showLogoutConfirm && (
        <div className={styles.modalOverlay} onClick={() => setShowLogoutConfirm(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalIconBox}>
              <LogOut size={30} color="#ef4444" />
            </div>
            <h3 className={styles.modalTitle}>Sign out?</h3>
            <p className={styles.modalSubtitle}>
              You&apos;ll be signed out of <strong>{user?.email}</strong> on this device. Sign in again anytime to get back to your courses and certificates.
            </p>
            <div className={styles.modalActions}>
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className={styles.modalCancelBtn}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  logout();
                  router.push('/login');
                }}
                className={styles.modalConfirmBtn}
                id="confirm-logout-btn"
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
