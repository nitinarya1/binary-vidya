'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import styles from './my-learning.module.css';
import { ConfirmNameModal } from '../../components/ConfirmNameModal';
import { ArrowRight } from 'lucide-react';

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
  const { user, token, isLoading: authLoading } = useAuth();

  const [courses, setCourses] = useState<EnrolledCourse[]>([]);
  const [liveSessions, setLiveSessions] = useState<any[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'course' | 'internship'>('all');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [confirmingCourseForCert, setConfirmingCourseForCert] = useState<EnrolledCourse | null>(null);
  const [issuingCertLoading, setIssuingCertLoading] = useState(false);

  // Enrolments for the signed-in user. The server reads who you are from the token.
  useEffect(() => {
    if (authLoading) return;
    if (!user || !token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setLoadError(false);
        const res = await fetch('/api/enrollments/my-learning', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!cancelled && data.success && Array.isArray(data.courses)) setCourses(data.courses.filter(Boolean));
        else if (!cancelled) setLoadError(true);
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, token, authLoading]);

  // Live and upcoming classes, refreshed every 30 seconds while the page is open.
  useEffect(() => {
    if (!user || courses.length === 0) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch('/api/live/sessions');
        const data = await res.json();
        if (!cancelled && data.success && Array.isArray(data.sessions)) setLiveSessions(data.sessions);
      } catch {
        /* the banner is optional; ignore network errors */
      }
    };
    load();
    const id = setInterval(load, 30000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [user, courses.length]);

  const sessionMatchesCourse = (session: any, course: EnrolledCourse) => {
    const sId = String(session?.courseId || '').toLowerCase().trim();
    const sTitle = String(session?.courseTitle || '').toLowerCase().trim();
    const cId = String(course.id || '').toLowerCase();
    const cSlug = String(course.slug || '').toLowerCase();
    const cTitle = String(course.title || '').toLowerCase().trim();
    if (sId && (sId === cId || sId === cSlug)) return true;
    return Boolean(sTitle && cTitle && (sTitle === cTitle || sTitle.includes(cTitle) || cTitle.includes(sTitle)));
  };

  const mySessions = liveSessions.filter((s) => courses.some((c) => sessionMatchesCourse(s, c)));
  const liveNow = mySessions.find((s) => s?.status === 'live');
  const nextScheduled = mySessions
    .filter((s) => s?.status === 'scheduled' && s.scheduledAt && new Date(s.scheduledAt).getTime() > Date.now())
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())[0];

  const handleCertificate = (course: EnrolledCourse) => {
    setNotice(null);
    if (course.certificateId) router.push(`/certificates/${encodeURIComponent(course.certificateId)}`);
    else if (course.certificateUnlocked) setConfirmingCourseForCert(course);
  };

  const handleConfirmCertificateName = async (confirmedName: string) => {
    if (!confirmingCourseForCert || !token) return;
    try {
      setIssuingCertLoading(true);
      const res = await fetch('/api/certificates/issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ courseId: confirmingCourseForCert.id, studentName: confirmedName }),
      });
      const data = await res.json();
      if (data.success && data.certificateId) {
        const issuedFor = confirmingCourseForCert.id;
        setConfirmingCourseForCert(null);
        setCourses((prev) =>
          prev.map((c) => (c.id === issuedFor ? { ...c, certificateId: data.certificateId, certificateUnlocked: true } : c))
        );
        router.push(`/certificates/${encodeURIComponent(data.certificateId)}`);
      } else {
        setConfirmingCourseForCert(null);
        setNotice(data.message || "We couldn't issue your certificate. Try again or email support@binaryvidya.com.");
      }
    } catch {
      setConfirmingCourseForCert(null);
      setNotice("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setIssuingCertLoading(false);
    }
  };

  const counts = {
    all: courses.length,
    course: courses.filter((c) => c.type === 'course').length,
    internship: courses.filter((c) => c.type === 'internship').length,
  };
  const visible = filterType === 'all' ? courses : courses.filter((c) => c.type === filterType);
  const showTabs = counts.course > 0 && counts.internship > 0;

  if (authLoading) {
    return (
      <div className={styles.container}>
        <p className={styles.muted}>Loading…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className={styles.container}>
        <div className={styles.emptyState}>
          <h1 className={styles.emptyTitle}>Sign in to see your learning</h1>
          <p className={styles.emptySubtitle}>Your classes, recordings and certificates live here.</p>
          <Link href="/login?next=/my-learning" className={styles.primaryBtn}>
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  const firstName = (user.name || '').trim().split(/\s+/)[0];

  return (
    <div className={styles.container}>
      <header className={styles.pageHead}>
        <h1 className={styles.pageTitle}>{firstName ? `Hi ${firstName}` : 'My learning'}</h1>
        <p className={styles.muted}>Continue where you left off.</p>
      </header>

      {liveNow ? (
        <div className={`${styles.banner} ${styles.bannerLive}`}>
          <div>
            <p className={styles.bannerLabel}>
              <span className={styles.liveDot} aria-hidden="true" /> Live now
            </p>
            <p className={styles.bannerTitle}>{liveNow.title}</p>
          </div>
          <Link href={`/live/${encodeURIComponent(liveNow.meetingId || liveNow._id)}`} className={styles.primaryBtn}>
            Join class
          </Link>
        </div>
      ) : nextScheduled ? (
        <div className={styles.banner}>
          <div>
            <p className={styles.bannerLabel}>Next live class</p>
            <p className={styles.bannerTitle}>{nextScheduled.title}</p>
          </div>
          <p className={styles.bannerTime}>
            {new Date(nextScheduled.scheduledAt).toLocaleString('en-IN', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              hour: 'numeric',
              minute: '2-digit',
            })}
          </p>
        </div>
      ) : null}

      {notice && (
        <p className={styles.notice} role="alert">
          {notice}
        </p>
      )}

      {showTabs && (
        <div className={styles.tabs} role="tablist" aria-label="Filter">
          {(
            [
              ['all', 'All'],
              ['course', 'Courses'],
              ['internship', 'Training & internships'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filterType === key}
              onClick={() => setFilterType(key)}
              className={`${styles.tab} ${filterType === key ? styles.tabActive : ''}`}
            >
              {label} <span className={styles.tabCount}>{counts[key]}</span>
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className={styles.list}>
          {[0, 1].map((i) => (
            <div key={i} className={`${styles.row} ${styles.skeleton}`} />
          ))}
        </div>
      ) : loadError ? (
        <div className={styles.emptyState}>
          <h2 className={styles.emptyTitle}>We couldn&apos;t load your programs</h2>
          <p className={styles.emptySubtitle}>Refresh the page. If it keeps happening, email support@binaryvidya.com.</p>
        </div>
      ) : visible.length === 0 ? (
        <div className={styles.emptyState}>
          <h2 className={styles.emptyTitle}>You haven&apos;t enrolled in anything yet</h2>
          <p className={styles.emptySubtitle}>Pick a weekend program or a self-paced course to get started.</p>
          <div className={styles.emptyActions}>
            <Link href="/training-and-internship" className={styles.primaryBtn}>
              See programs
            </Link>
            <Link href="/courses" className={styles.textLink}>
              Browse courses <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      ) : (
        <ul className={styles.list}>
          {visible.map((c) => {
            const total = c.totalLessons || 0;
            const done = Math.min(c.completedLessonsCount || 0, total || Infinity);
            const pct = Math.max(0, Math.min(100, Math.round(c.progressPercentage || 0)));
            const started = done > 0;
            return (
              <li key={c.id} className={styles.row}>
                <Link href={`/my-learning/watch?courseId=${encodeURIComponent(c.id)}`} className={styles.thumb} tabIndex={-1}>
                  {c.thumbnail ? (
                    <img src={c.thumbnail} alt="" loading="lazy" decoding="async" />
                  ) : (
                    <span className={styles.thumbFallback}>{(c.title || 'B')[0]}</span>
                  )}
                </Link>

                <div className={styles.rowBody}>
                  <p className={styles.rowMeta}>
                    {[c.type === 'internship' ? 'Training & internship' : 'Course', c.batchName, c.instructor]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  <h2 className={styles.rowTitle}>
                    <Link href={`/my-learning/watch?courseId=${encodeURIComponent(c.id)}`}>{c.title}</Link>
                  </h2>

                  <div className={styles.progress}>
                    <div
                      className={styles.progressTrack}
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${pct}% complete`}
                    >
                      <div className={styles.progressFill} style={{ width: `${pct}%` }} />
                    </div>
                    <span className={styles.progressText}>
                      {total > 0 ? `${done} of ${total} lessons` : `${pct}%`}
                    </span>
                  </div>
                </div>

                <div className={styles.rowActions}>
                  <Link href={`/my-learning/watch?courseId=${encodeURIComponent(c.id)}`} className={styles.primaryBtn}>
                    {pct >= 100 ? 'Review' : started ? 'Continue' : 'Start'}
                  </Link>
                  {c.certificateId ? (
                    <button type="button" onClick={() => handleCertificate(c)} className={styles.textBtn}>
                      View certificate
                    </button>
                  ) : c.certificateUnlocked ? (
                    <button type="button" onClick={() => handleCertificate(c)} className={styles.textBtn}>
                      Get certificate
                    </button>
                  ) : (
                    <span className={styles.certHint}>Certificate after all lessons</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {confirmingCourseForCert && (
        <ConfirmNameModal
          isOpen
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
