'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import styles from './my-learning.module.css';
import BinaryLoadingCircle from '../../components/BinaryLoadingCircle';
import { VideoPlayer } from '../../components/VideoPlayer';
import { ConfirmNameModal } from '../../components/ConfirmNameModal';
import {
  BookOpen,
  GraduationCap,
  Layers,
  Video,
  Clock,
  Award,
  CheckCircle2,
  PlayCircle,
  Play,
  ChevronLeft,
  ChevronRight,
  Film,
  ArrowRight,
  Sparkles,
  Search,
  ShieldCheck,
  X,
  LogOut,
  User as UserIcon,
  HelpCircle,
  Lock,
  Radio,
  Calendar,
} from 'lucide-react';

interface VideoLesson {
  id?: string;
  title: string;
  videoUrl: string;
  duration: string;
  thumbnail?: string;
  description?: string;
}

interface Chapter {
  id?: string;
  title: string;
  description?: string;
  lessons: VideoLesson[];
}

interface EnrolledCourse {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  level: string;
  duration: string;
  thumbnail?: string;
  instructor: string;
  chapters?: Chapter[];
  chaptersCount?: number;
  totalLessons?: number;
  batchName: string;
  enrolledAt: string;
  progressPercentage: number;
  completedLessons?: string[];
  completedLessonsCount: number;
  type: 'course' | 'internship';
  status: 'active' | 'completed' | 'paused';
  certificateUnlocked: boolean;
  certificateId?: string;
  certificateRecipientName?: string;
}

export default function MyLearningDashboardPage() {
  const router = useRouter();
  const { user, token, logout, isLoading: authLoading } = useAuth();

  const [courses, setCourses] = useState<EnrolledCourse[]>([]);
  const [liveSessions, setLiveSessions] = useState<any[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'course' | 'internship'>('all');
  const [loading, setLoading] = useState(true);

  // Certificate Issuance States
  const [confirmingCourseForCert, setConfirmingCourseForCert] = useState<EnrolledCourse | null>(null);
  const [issuingCertLoading, setIssuingCertLoading] = useState(false);

  // Claim or View Certificate
  const handleClaimOrDownloadCertificate = (course: EnrolledCourse) => {
    if (course.certificateId) {
      router.push(`/certificates/${course.certificateId}`);
    } else if (course.certificateUnlocked) {
      setConfirmingCourseForCert(course);
    } else {
      const remaining = Math.max(0, (course.totalLessons || 0) - (course.completedLessonsCount || 0));
      alert(
        `🔒 Certificate Locked\n\nYou have completed ${course.completedLessonsCount || 0} of ${
          course.totalLessons || 0
        } videos (${course.progressPercentage || 0}%).\n\nYou must watch and complete all ${
          remaining > 0 ? remaining : 'remaining'
        } video lectures to earn your verified certificate.`
      );
    }
  };

  // Confirm Name and Issue Certificate
  const handleConfirmCertificateName = async (confirmedName: string) => {
    if (!confirmingCourseForCert || !user?.email) return;
    try {
      setIssuingCertLoading(true);
      const res = await fetch('/api/certificates/issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId: confirmingCourseForCert.id,
          studentName: confirmedName,
          userEmail: user.email,
        }),
      });
      const data = await res.json();
      if (data.success && data.certificateId) {
        setConfirmingCourseForCert(null);
        // Update local courses state
        setCourses((prev) =>
          prev.map((c) =>
            c.id === confirmingCourseForCert.id
              ? { ...c, certificateId: data.certificateId, certificateUnlocked: true, progressPercentage: 100 }
              : c
          )
        );
        router.push(`/certificates/${data.certificateId}`);
      } else {
        alert(data.message || 'Failed to issue certificate');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to issue certificate');
    } finally {
      setIssuingCertLoading(false);
    }
  };

  // Navigate to dedicated watch page
  const handleStartLearning = (course: EnrolledCourse) => {
    router.push(`/my-learning/watch?courseId=${course.id}`);
  };



  // Fetch enrolled courses for the logged-in user
  useEffect(() => {
    async function fetchEnrolledCourses() {
      if (!user?.email) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const headers: any = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch(`/api/enrollments/my-learning?email=${encodeURIComponent(user.email)}`, {
          headers,
        });
        const data = await res.json();
        if (data.success && Array.isArray(data.courses)) {
          setCourses(data.courses);
        }
      } catch (err) {
        console.error('Failed to fetch enrolled learning courses:', err);
      } finally {
        setLoading(false);
      }
    }

    if (!authLoading) {
      fetchEnrolledCourses();
    }
  }, [user, token, authLoading]);

  // Fetch Live and Scheduled LMS Sessions
  useEffect(() => {
    async function fetchLiveSessions() {
      try {
        const res = await fetch('/api/live/sessions');
        const data = await res.json();
        if (data.success && Array.isArray(data.sessions)) {
          setLiveSessions(data.sessions);
        }
      } catch (err) {
        console.error('Failed to fetch live sessions:', err);
      }
    }
    fetchLiveSessions();
    const interval = setInterval(fetchLiveSessions, 7000);
    return () => clearInterval(interval);
  }, []);

  // Helper to check if a live session is for a specific enrolled course
  const isSessionForSpecificCourse = (session: any, course: EnrolledCourse) => {
    if (!session || !course) return false;
    const sCourseId = (session.courseId || '').toString().toLowerCase().trim();
    const sCourseTitle = (session.courseTitle || '').toString().toLowerCase().trim();
    const sTargetType = (session.targetType || '').toLowerCase();

    const cId = (course.id || '').toString().toLowerCase().trim();
    const cSlug = (course.slug || '').toString().toLowerCase().trim();
    const cTitle = (course.title || '').toString().toLowerCase().trim();
    const cType = (course.type || '').toLowerCase();

    // 1. Direct ID or Slug match
    if (sCourseId && (sCourseId === cId || sCourseId === cSlug)) return true;

    // 2. Direct Title exact or substring match
    if (
      sCourseTitle &&
      cTitle &&
      (sCourseTitle === cTitle || sCourseTitle.includes(cTitle) || cTitle.includes(sCourseTitle))
    ) {
      return true;
    }

    // 3. Internship matching
    if (
      (cType === 'internship' || cTitle.includes('internship') || cSlug.includes('internship')) &&
      (sTargetType === 'internship' || sCourseTitle.includes('internship') || sCourseId.includes('internship'))
    ) {
      if (
        (cSlug.includes('frontend') || cTitle.includes('frontend')) &&
        (sCourseTitle.includes('frontend') || sCourseId.includes('frontend'))
      ) {
        return true;
      }
    }

    // 4. Fuzzy title match
    const cleanCTitle = cTitle.replace(/[^a-z0-9]/g, ' ').trim();
    const cleanSTitle = sCourseTitle.replace(/[^a-z0-9]/g, ' ').trim();
    if (cleanCTitle.length > 5 && cleanSTitle.includes(cleanCTitle)) return true;

    return false;
  };

  // Helper to check if a live session is for ANY of the student's purchased/enrolled courses
  const isSessionForPurchasedCourse = (session: any) => {
    return courses.some((c) => isSessionForSpecificCourse(session, c));
  };

  // Filter live sessions strictly to those scheduled or active for courses/internships the student has purchased
  const purchasedLiveSessions = liveSessions.filter(isSessionForPurchasedCourse);
  const activeLiveSession = purchasedLiveSessions.find((s) => s.status === 'live');
  const upcomingScheduledSessions = purchasedLiveSessions.filter((s) => s.status === 'scheduled');

  // Filtered courses based on active tab
  const filteredCourses = courses.filter((c) => {
    if (filterType === 'all') return true;
    return c.type === filterType;
  });

  // Calculate high-level metrics
  const totalLessonsAvailable = courses.reduce((acc, c) => acc + (c.totalLessons || 0), 0);
  const certificatesEarned = courses.filter((c) => c.certificateUnlocked).length;

  return (
    <div className={styles.container}>
      {/* Navbar */}
      <nav className={styles.navbar}>
        <div className={styles.navWrapper}>
          <Link href="/" className={styles.brandLink} title="Binary Vidya">
            <img
              src="/images/binary-vidya-icon.png"
              alt="Binary Vidya"
              className={styles.brandNavIcon}
            />
            <img
              src="/images/binary-vidya-wordmark.png"
              alt="Binary Vidya"
              className={styles.brandNavWordmark}
            />
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Link href="/#courses" className={styles.navBtn}>
              Courses
            </Link>
            <Link href="/training-and-internship" className={styles.navBtn}>
              Training &amp; Internships
            </Link>
            <Link href="/lms" className={styles.navBtn}>
              My Learning
            </Link>
            {user && (
              <Link
                href="/profile"
                className={`${styles.navBtn} ${styles.profileNavBtn}`}
                title="Profile Settings"
              >
                <div className={styles.profileNavAvatar}>
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name || 'User'}
                      className={styles.profileNavAvatarImg}
                    />
                  ) : (
                    user.name ? user.name.charAt(0).toUpperCase() : 'U'
                  )}
                </div>
                <span>{user.name || 'Profile'}</span>
              </Link>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      {authLoading ? (
        <div style={{ padding: '80px 24px', display: 'flex', justifyContent: 'center' }}>
          <BinaryLoadingCircle fullscreen={false} size={42} text="Loading..." />
        </div>
      ) : !user ? (
        /* Not Logged In State */
        <div className={styles.emptyState}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
            <img
              src="/images/binary-vidya-icon.png"
              alt="Binary Vidya"
              style={{ height: '60px', width: 'auto', objectFit: 'contain' }}
            />
          </div>
          <h2 className={styles.emptyTitle}>Sign In to Access Your Learning Dashboard</h2>
          <p className={styles.emptySubtitle}>
            Access your personalized learning portal, ongoing batches, hands-on code projects, and certificates.
          </p>
          <Link href="/login" className={styles.exploreBtn}>
            Sign In to Account <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <>
          {/* Hero Welcome Header */}
          <header className={styles.heroHeader}>
            <div className={styles.heroContent}>
              <h1 className={styles.heroTitle}>My Learning</h1>

              {/* Metrics Row */}
              <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                  <div className={styles.statIconBox} style={{ background: '#eff6ff', color: '#2563eb' }}>
                    <BookOpen size={22} />
                  </div>
                  <div>
                    <div className={styles.statValue}>{courses.length}</div>
                    <div className={styles.statLabel}>Enrolled Batches</div>
                  </div>
                </div>

                <div className={styles.statCard}>
                  <div className={styles.statIconBox} style={{ background: '#faf5ff', color: '#7c3aed' }}>
                    <Video size={22} />
                  </div>
                  <div>
                    <div className={styles.statValue}>{totalLessonsAvailable}</div>
                    <div className={styles.statLabel}>Total Video Lectures</div>
                  </div>
                </div>

                <div className={styles.statCard}>
                  <div className={styles.statIconBox} style={{ background: '#ecfdf5', color: '#059669' }}>
                    <Award size={22} />
                  </div>
                  <div>
                    <div className={styles.statValue}>{certificatesEarned}</div>
                    <div className={styles.statLabel}>Certificates Unlocked</div>
                  </div>
                </div>
              </div>
            </div>
          </header>

          {/* Main Dashboard Body */}
          <main className={styles.mainLayout}>


            {/* Filter Tabs Bar */}
            <div className={styles.controlsBar}>
              <div className={styles.tabButtonsRow}>
                <button
                  onClick={() => setFilterType('all')}
                  className={`${styles.tabBtn} ${filterType === 'all' ? styles.tabBtnActive : ''}`}
                >
                  All Enrolled Programs ({courses.length})
                </button>
                <button
                  onClick={() => setFilterType('course')}
                  className={`${styles.tabBtn} ${filterType === 'course' ? styles.tabBtnActive : ''}`}
                >
                  Technical Courses ({courses.filter((c) => c.type === 'course').length})
                </button>
                <button
                  onClick={() => setFilterType('internship')}
                  className={`${styles.tabBtn} ${filterType === 'internship' ? styles.tabBtnActive : ''}`}
                >
                  Training &amp; Internships ({courses.filter((c) => c.type === 'internship').length})
                </button>
              </div>
            </div>

            {/* Content Display */}
            {loading ? (
              <div style={{ textAlign: 'center', padding: '60px', color: '#64748b' }}>
                Fetching your enrolled programs and video records...
              </div>
            ) : filteredCourses.length === 0 ? (
              /* Empty State (User has 0 enrollments) */
              <div className={styles.emptyState}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '14px' }}>
                  <img
                    src="/images/binary-vidya-icon.png"
                    alt="Binary Vidya"
                    style={{ height: '54px', width: 'auto', objectFit: 'contain' }}
                  />
                </div>
                <h3 className={styles.emptyTitle}>No Enrolled Programs Found</h3>
                <p className={styles.emptySubtitle}>
                  You are not currently enrolled in any courses or batches under this category. Discover our flagship technical roadmaps to get started.
                </p>
                <Link href="/courses" className={styles.exploreBtn}>
                  Explore Available Masterclasses <ArrowRight size={16} />
                </Link>
              </div>
            ) : (
              /* Enrolled Courses Grid */
              <div className={styles.enrolledGrid}>
                {filteredCourses.map((enrolled) => (
                  <div key={enrolled.id} className={styles.courseCard}>
                    {/* Banner & Thumbnail */}
                    <div className={styles.cardBanner}>
                      {enrolled.thumbnail ? (
                        <img src={enrolled.thumbnail} alt={enrolled.title} className={styles.thumbnailImg} />
                      ) : (
                        <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                          <PlayCircle size={48} opacity={0.8} />
                        </div>
                      )}

                      <div className={styles.bannerOverlay}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div className={styles.batchBadge}>
                            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#ffffff', display: 'inline-block' }} />
                            {enrolled.batchName}
                          </div>
                          <span className={styles.categoryBadge}>{enrolled.category}</span>
                        </div>

                        <div style={{ color: '#ffffff', fontSize: '12px', fontWeight: 600 }}>
                          {enrolled.duration} • {enrolled.totalLessons} Lectures Available
                        </div>
                      </div>
                    </div>

                    {/* Body */}
                    <div className={styles.cardBody}>
                      <h3 className={styles.courseTitle}>{enrolled.title}</h3>
                      <p className={styles.courseDesc}>{enrolled.description}</p>

                      {/* Progress Section */}
                      <div className={styles.progressContainer}>
                        <div className={styles.progressMeta}>
                          <span style={{ color: '#0f172a' }}>
                            {enrolled.progressPercentage}% Completed
                          </span>
                          <span style={{ color: '#64748b' }}>
                            {enrolled.completedLessonsCount} of {enrolled.totalLessons} lectures
                          </span>
                        </div>
                        <div className={styles.progressBarBg}>
                          <div
                            className={styles.progressBarFill}
                            style={{ width: `${Math.max(4, enrolled.progressPercentage)}%` }}
                          />
                        </div>
                      </div>

                      {/* Metadata Row */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>
                        <span>
                          Instructor: <strong>{enrolled.instructor}</strong>
                        </span>
                        <span style={{ color: enrolled.certificateUnlocked ? '#059669' : '#d97706', fontWeight: 700 }}>
                          {enrolled.certificateUnlocked ? '🏆 Certificate Unlocked' : '⏳ Certificate in Progress'}
                        </span>
                      </div>

                      {/* Actions - Minimal Light Theme Simple Buttons Without Boxes */}
                      <div className={styles.cardFooter} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                        <Link
                          href={`/my-learning/watch?courseId=${enrolled.id}`}
                          className={styles.minimalStartBtn}
                        >
                          <PlayCircle size={17} /> Enter Batch &amp; Lectures &rarr;
                        </Link>

                        {enrolled.certificateId ? (
                          <button
                            type="button"
                            onClick={() => handleClaimOrDownloadCertificate(enrolled)}
                            className={styles.minimalCertBtn}
                            title="View official verified certificate"
                          >
                            <Award size={15} />
                            View Certificate
                          </button>
                        ) : enrolled.certificateUnlocked ? (
                          <button
                            type="button"
                            onClick={() => handleClaimOrDownloadCertificate(enrolled)}
                            className={styles.minimalClaimBtn}
                            title="Claim your verified completion certificate"
                          >
                            <Award size={15} />
                            Claim Certificate
                          </button>
                        ) : (
                          <span
                            className={styles.minimalLockedText}
                            title={`Complete all ${enrolled.totalLessons} videos to unlock certificate`}
                          >
                            <Lock size={14} />
                            Cert. Locked ({enrolled.completedLessonsCount}/{enrolled.totalLessons})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </main>
        </>
      )}

      {/* Name Confirmation Modal Before Certificate Issuance */}
      {confirmingCourseForCert && (
        <ConfirmNameModal
          isOpen={!!confirmingCourseForCert}
          onClose={() => setConfirmingCourseForCert(null)}
          defaultName={user?.name || ''}
          courseTitle={confirmingCourseForCert.title}
          onConfirm={handleConfirmCertificateName}
          loading={issuingCertLoading}
        />
      )}
    </div>
  );
}
