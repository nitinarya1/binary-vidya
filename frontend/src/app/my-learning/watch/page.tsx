'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext';
import { VideoPlayer } from '../../../components/VideoPlayer';
import BinaryLoadingCircle from '../../../components/BinaryLoadingCircle';
import styles from './watch.module.css';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Circle,
  Play,
  PlayCircle,
  Award,
  Video,
  Radio,
  Clock,
  Layers,
  FolderGit2,
  GraduationCap,
  BookOpen,
} from 'lucide-react';

interface Lesson {
  id?: string;
  title: string;
  videoUrl: string;
  videoName?: string;
  pptUrl?: string;
  pptName?: string;
  duration?: string;
  thumbnail?: string;
  description?: string;
}

interface Chapter {
  id?: string;
  title: string;
  lessons: Lesson[];
}

interface EnrolledCourse {
  id: string;
  title: string;
  slug: string;
  thumbnail?: string;
  type: 'course' | 'internship';
  category: string;
  instructor: string;
  batchName: string;
  chapters?: Chapter[];
  totalLessons: number;
  completedLessonsCount: number;
  progressPercentage: number;
  certificateUnlocked: boolean;
  certificateId?: string;
}

interface LiveSession {
  _id?: string;
  id?: string;
  meetingId: string;
  title: string;
  courseTitle: string;
  courseId: string;
  targetType?: 'course' | 'internship';
  section?: string;
  instructorName?: string;
  scheduledAt?: string;
  status: 'scheduled' | 'live' | 'ended';
}

function WatchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const courseIdParam = searchParams?.get('courseId');

  const { user, token, isLoading: authLoading } = useAuth();

  const [courses, setCourses] = useState<EnrolledCourse[]>([]);
  const [liveSessions, setLiveSessions] = useState<LiveSession[]>([]);
  const [loading, setLoading] = useState(true);

  // Active playing state
  const [activeCourse, setActiveCourse] = useState<EnrolledCourse | null>(null);
  const [activeSection, setActiveSection] = useState<'training' | 'minor' | 'major' | string>('training');
  const [currentPlayingLesson, setCurrentPlayingLesson] = useState<{
    chapterIdx: number;
    lessonIdx: number;
    lesson: Lesson;
  } | null>(null);

  const [completedLessonKeys, setCompletedLessonKeys] = useState<Set<string>>(new Set());

  // 1. Fetch Enrolled Courses with Fallback to Course / Internship APIs
  const loadCourseData = async () => {
    try {
      setLoading(true);
      let foundTarget: EnrolledCourse | null = null;

      // 1. Try to fetch from user's enrollments
      const email = user?.email || (typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('bv_user') || '{}')?.email : null);
      const tokenVal = token || (typeof window !== 'undefined' ? localStorage.getItem('bv_token') : null);

      try {
        const headers: any = { 'Content-Type': 'application/json' };
        if (tokenVal) headers['Authorization'] = `Bearer ${tokenVal}`;

        const url = email
          ? `/api/enrollments/my-learning?email=${encodeURIComponent(email)}`
          : '/api/enrollments/my-learning';

        const res = await fetch(url, { headers });
        const data = await res.json();
        if (data.success && Array.isArray(data.courses) && data.courses.length > 0) {
          setCourses(data.courses);
          if (courseIdParam) {
            foundTarget = data.courses.find(
              (c: EnrolledCourse) =>
                c.id === courseIdParam ||
                c.slug === courseIdParam ||
                (c.id && courseIdParam && c.id.toLowerCase() === courseIdParam.toLowerCase()) ||
                (c.slug && courseIdParam && c.slug.toLowerCase() === courseIdParam.toLowerCase())
            ) || null;
          } else {
            foundTarget = data.courses[0];
          }
        }
      } catch (err) {
        console.warn('Failed to load from enrollments:', err);
      }

      // 2. Direct Fallback if not found in enrollments (direct link, admin test, or id match)
      if (!foundTarget && courseIdParam) {
        // 2a. Try fetching course by ID or slug from /api/courses/${courseIdParam}
        try {
          const token = typeof window !== 'undefined' ? localStorage.getItem('bv_token') : null;
          const courseRes = await fetch(`/api/courses/${courseIdParam}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          });
          if (courseRes.ok) {
            const courseData = await courseRes.json();
            if (courseData.success && courseData.course) {
              const c = courseData.course;
              const chapters = Array.isArray(c.chapters) ? c.chapters : [];
              let totalLsn = 0;
              chapters.forEach((ch: any) => { totalLsn += (ch.lessons?.length || 0); });

              foundTarget = {
                id: c.id || c._id || courseIdParam,
                title: c.title,
                slug: c.slug || courseIdParam,
                thumbnail: c.thumbnail,
                type: 'course',
                category: c.category || 'Courses',
                instructor: typeof c.instructor === 'string' ? c.instructor : (c.instructor?.name || 'Binary Vidya Faculty'),
                batchName: 'Active Batch',
                chapters,
                totalLessons: totalLsn || 10,
                completedLessonsCount: 0,
                progressPercentage: 0,
                certificateUnlocked: false,
              };
            }
          }
        } catch (e) {
          console.warn('Direct course fetch failed:', e);
        }

        // 2b. Try fetching training-internship if still not found
        if (!foundTarget) {
          try {
            const tRes = await fetch('/api/training-internship');
            if (tRes.ok) {
              const tData = await tRes.json();
              const progs = Array.isArray(tData.programs) ? tData.programs : [tData.program];
              const match = progs.find((p: any) => p && (p.id === courseIdParam || p.slug === courseIdParam || p._id === courseIdParam)) || progs[0];
              if (match) {
                const chapters = Array.isArray(match.sections) && match.sections.length > 0
                  ? match.sections.map((sec: any, sIdx: number) => ({
                      id: `sec-${sIdx}`,
                      title: sec.title || `Section ${sIdx + 1}: ${sec.tagline || 'Industrial Training'}`,
                      lessons: Array.isArray(sec.modules) && sec.modules.length > 0
                        ? sec.modules.map((m: any, mIdx: number) => ({
                            id: `mod-${sIdx}-${mIdx}`,
                            title: m.title || `Module ${m.moduleNumber || mIdx + 1}`,
                            videoUrl: m.videoUrl || '',
                            duration: m.duration || '2 Hours',
                            thumbnail: match.thumbnail || '',
                          }))
                        : [
                            {
                              id: `mod-${sIdx}-default`,
                              title: `${sec.title || 'Curriculum Section'} - Lecture`,
                              videoUrl: '',
                              duration: '2 Hours',
                              thumbnail: match.thumbnail || '',
                            }
                          ],
                    }))
                  : [];

                let totalLsn = 0;
                chapters.forEach((ch: any) => { totalLsn += ch.lessons.length; });

                foundTarget = {
                  id: match.id || courseIdParam,
                  title: match.title || 'Frontend Developer Training & Internship',
                  slug: match.slug || 'frontend-developer-training-internship',
                  thumbnail: match.thumbnail,
                  type: 'internship',
                  category: 'Training & Internship',
                  instructor: 'Binary Vidya Technical Mentors',
                  batchName: 'Weekend Industrial Cohort 2026',
                  chapters,
                  totalLessons: totalLsn || 12,
                  completedLessonsCount: 0,
                  progressPercentage: 0,
                  certificateUnlocked: false,
                };
              }
            }
          } catch (e) {
            console.warn('Training internship fallback failed:', e);
          }
        }
      }

      if (foundTarget) {
        setActiveCourse(foundTarget);

        // Select initial playing lesson
        const firstCh = foundTarget.chapters?.find((ch: any) => ch.lessons && ch.lessons.length > 0) || foundTarget.chapters?.[0];
        if (firstCh?.lessons?.[0]) {
          const chIdx = Math.max(0, foundTarget.chapters?.indexOf(firstCh) ?? 0);
          setCurrentPlayingLesson({
            chapterIdx: chIdx,
            lessonIdx: 0,
            lesson: firstCh.lessons[0],
          });
        }
      }
    } catch (err) {
      console.error('Failed to load courses:', err);
    } finally {
      setLoading(false);
    }
  };

  // 2. Fetch Live Sessions with polling
  const fetchLiveSessions = async () => {
    try {
      const res = await fetch('/api/live/sessions');
      const data = await res.json();
      if (data.success && Array.isArray(data.sessions)) {
        setLiveSessions(data.sessions);
      }
    } catch (err) {
      console.error('Failed to fetch live sessions:', err);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      loadCourseData();
      fetchLiveSessions();

      const timer = setInterval(() => {
        fetchLiveSessions();
      }, 6000);
      return () => clearInterval(timer);
    }
  }, [authLoading, user, token, courseIdParam]);

  // Saves one lesson's state on the server, which is what unlocks the certificate.
  const saveLessonProgress = (courseId: string, lessonId: string, completed: boolean) => {
    if (!token) return;
    fetch('/api/enrollments/update-progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ courseId, lessonId, completed }),
    }).catch(() => {
      /* kept locally; it will sync on the next visit */
    });
  };

  // Completed lessons: the server's record plus anything only saved in this browser
  // (older versions kept progress locally), which is uploaded once.
  useEffect(() => {
    if (!activeCourse) return;
    const serverKeys: string[] = Array.isArray((activeCourse as any).completedLessons)
      ? (activeCourse as any).completedLessons
      : [];
    let localKeys: string[] = [];
    try {
      const stored = localStorage.getItem(`bv_progress_${activeCourse.id}`);
      if (stored) localKeys = JSON.parse(stored);
    } catch {}
    const merged = new Set<string>([...serverKeys, ...localKeys]);
    setCompletedLessonKeys(merged);
    localKeys
      .filter((k) => !serverKeys.includes(k))
      .forEach((k) => saveLessonProgress(activeCourse.id, k, true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCourse]);

  // Mark lesson as complete
  const toggleLessonComplete = (chapterIdx: number, lessonIdx: number, lessonTitle: string) => {
    if (!activeCourse) return;
    const key = `${chapterIdx}-${lessonIdx}-${lessonTitle}`;
    const next = new Set(completedLessonKeys);
    const nowComplete = !next.has(key);
    if (nowComplete) next.add(key);
    else next.delete(key);
    setCompletedLessonKeys(next);
    saveLessonProgress(activeCourse.id, key, nowComplete);
    try {
      localStorage.setItem(`bv_progress_${activeCourse.id}`, JSON.stringify(Array.from(next)));
    } catch {}
  };

  // Lesson Navigation: Next / Previous
  const handleNextLesson = () => {
    if (!activeCourse?.chapters || !currentPlayingLesson) return;
    const { chapterIdx, lessonIdx } = currentPlayingLesson;
    const currentChapter = activeCourse.chapters[chapterIdx];

    if (lessonIdx + 1 < (currentChapter?.lessons?.length || 0)) {
      setCurrentPlayingLesson({
        chapterIdx,
        lessonIdx: lessonIdx + 1,
        lesson: currentChapter.lessons[lessonIdx + 1],
      });
    } else if (chapterIdx + 1 < activeCourse.chapters.length) {
      const nextChapter = activeCourse.chapters[chapterIdx + 1];
      if (nextChapter?.lessons?.[0]) {
        setCurrentPlayingLesson({
          chapterIdx: chapterIdx + 1,
          lessonIdx: 0,
          lesson: nextChapter.lessons[0],
        });
      }
    }
  };

  const handlePrevLesson = () => {
    if (!activeCourse?.chapters || !currentPlayingLesson) return;
    const { chapterIdx, lessonIdx } = currentPlayingLesson;

    if (lessonIdx > 0) {
      const currentChapter = activeCourse.chapters[chapterIdx];
      setCurrentPlayingLesson({
        chapterIdx,
        lessonIdx: lessonIdx - 1,
        lesson: currentChapter.lessons[lessonIdx - 1],
      });
    } else if (chapterIdx > 0) {
      const prevChapter = activeCourse.chapters[chapterIdx - 1];
      const lastIdx = (prevChapter?.lessons?.length || 1) - 1;
      if (prevChapter?.lessons?.[lastIdx]) {
        setCurrentPlayingLesson({
          chapterIdx: chapterIdx - 1,
          lessonIdx: lastIdx,
          lesson: prevChapter.lessons[lastIdx],
        });
      }
    }
  };

  // Helper: Live sessions matching this course and specific section
  const getSectionLiveSession = (secKey: string) => {
    if (!activeCourse) return null;
    return liveSessions.find((s) => {
      const matchCourse =
        s.courseId === activeCourse.id ||
        s.courseId === activeCourse.slug ||
        (s.courseTitle && activeCourse.title && s.courseTitle.toLowerCase().includes(activeCourse.title.toLowerCase().substring(0, 15)));

      if (!matchCourse) return false;

      // Section match
      const sessionSec = (s.section || 'training').toLowerCase();
      const targetSec = secKey.toLowerCase();

      if (targetSec === 'training') {
        return sessionSec === 'training' || sessionSec === 'core';
      }
      if (targetSec === 'minor') {
        return sessionSec === 'minor' || sessionSec.includes('minor');
      }
      if (targetSec === 'major') {
        return sessionSec === 'major' || sessionSec.includes('major');
      }
      return sessionSec === targetSec;
    });
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-soft)', color: 'var(--text-muted)' }}>
        Loading video lectures...
      </div>
    );
  }

  if (!activeCourse) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-soft)', padding: '20px' }}>
        <h3 style={{ margin: '0 0 10px', fontSize: '18px', fontWeight: 800 }}>Program Not Found</h3>
        <Link href="/my-learning" style={{ color: '#ea580c', fontWeight: 700, textDecoration: 'none' }}>
          ← Return to LMS Dashboard
        </Link>
      </div>
    );
  }

  const isInternship = activeCourse.type === 'internship';
  const totalLessons = activeCourse.totalLessons || 1;
  const completedCount = completedLessonKeys.size;
  const progressPercent = Math.min(100, Math.round((completedCount / totalLessons) * 100));

  return (
    <div className={styles.watchContainer}>
      {/* Top Header */}
      <header className={styles.watchHeader}>
        <div className={styles.headerLeft}>
          <Link href="/my-learning" className={styles.backBtn} title="Back to Enrolled Programs">
            <ChevronLeft size={16} />
            <span>Back to My Learning</span>
          </Link>

          <div className={styles.headerMeta}>
            <div className={styles.headerTitleRow}>
              <span className={styles.batchBadge}>{activeCourse.batchName}</span>
              <h2 className={styles.headerTitle}>{activeCourse.title}</h2>
            </div>
            <p className={styles.headerInstructor}>Instructor: {activeCourse.instructor}</p>
          </div>
        </div>

        <div className={styles.headerRight}>
          {activeCourse.certificateId ? (
            <Link href={`/certificates/${activeCourse.certificateId}`} className={styles.certBtn} target="_blank">
              <Award size={15} /> View Certificate
            </Link>
          ) : progressPercent >= 100 || activeCourse.certificateUnlocked ? (
            <Link href="/my-learning" className={styles.certBtn}>
              <Award size={15} /> Claim Certificate
            </Link>
          ) : null}
        </div>
      </header>

      {/* Main Responsive Layout */}
      <main className={styles.watchMain}>
        {/* Left Column: Responsive Video Player Stage */}
        <div className={styles.videoStageCol}>
          <div className={styles.videoPlayerWrapper}>
            {currentPlayingLesson ? (
              <VideoPlayer
                key={`${activeCourse.id}-${currentPlayingLesson.chapterIdx}-${currentPlayingLesson.lessonIdx}-${currentPlayingLesson.lesson.title}`}
                src={currentPlayingLesson.lesson.videoUrl}
                title={currentPlayingLesson.lesson.title}
                poster={currentPlayingLesson.lesson.thumbnail || activeCourse.thumbnail}
                autoPlay={true}
                onEnded={handleNextLesson}
                onBack={() => router.push('/my-learning')}
              />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                Select a video lesson to start
              </div>
            )}
          </div>

          {/* Active Lesson Bar with Controls */}
          {currentPlayingLesson && (
            <div className={styles.lessonBar}>
              <div className={styles.lessonTitleMeta}>
                <span className={styles.activeSectionTag}>
                  {isInternship
                    ? activeSection === 'training'
                      ? 'Training'
                      : activeSection === 'minor'
                      ? 'Minor Project'
                      : 'Major Project'
                    : `Chapter ${currentPlayingLesson.chapterIdx + 1}`}
                </span>
                <h3 className={styles.activeLessonTitle}>{currentPlayingLesson.lesson.title}</h3>
              </div>

              <div className={styles.lessonNavButtons}>
                <button
                  type="button"
                  onClick={() =>
                    toggleLessonComplete(
                      currentPlayingLesson.chapterIdx,
                      currentPlayingLesson.lessonIdx,
                      currentPlayingLesson.lesson.title
                    )
                  }
                  className={styles.navBtn}
                  style={{
                    color: completedLessonKeys.has(
                      `${currentPlayingLesson.chapterIdx}-${currentPlayingLesson.lessonIdx}-${currentPlayingLesson.lesson.title}`
                    )
                      ? '#059669'
                      : '#78716c',
                    borderColor: completedLessonKeys.has(
                      `${currentPlayingLesson.chapterIdx}-${currentPlayingLesson.lessonIdx}-${currentPlayingLesson.lesson.title}`
                    )
                      ? '#6ee7b7'
                      : '#d6d3d1',
                  }}
                >
                  {completedLessonKeys.has(
                    `${currentPlayingLesson.chapterIdx}-${currentPlayingLesson.lessonIdx}-${currentPlayingLesson.lesson.title}`
                  ) ? (
                    <CheckCircle2 size={15} color="#059669" />
                  ) : (
                    <Circle size={15} />
                  )}
                  <span>
                    {completedLessonKeys.has(
                      `${currentPlayingLesson.chapterIdx}-${currentPlayingLesson.lessonIdx}-${currentPlayingLesson.lesson.title}`
                    )
                      ? 'Completed'
                      : 'Mark Complete'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handlePrevLesson}
                  disabled={currentPlayingLesson.chapterIdx === 0 && currentPlayingLesson.lessonIdx === 0}
                  className={styles.navBtn}
                >
                  <ChevronLeft size={15} /> Prev
                </button>

                <button type="button" onClick={handleNextLesson} className={`${styles.navBtn} ${styles.nextBtn}`}>
                  <span>Next</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Clean Sections & Video Playlist */}
        <aside className={styles.playlistCol}>
          <div className={styles.playlistCard}>
            <div className={styles.playlistHeader}>
              <h4 className={styles.playlistTitle}>Lectures &amp; Curriculum</h4>
              <span className={styles.progressPill}>{progressPercent}% Progress</span>
            </div>

            {/* If Training & Internship: Section Tabs (Training / Minor Project / Major Project) */}
            {isInternship && (
              <div className={styles.sectionTabs}>
                <button
                  type="button"
                  onClick={() => setActiveSection('training')}
                  className={`${styles.sectionTabBtn} ${activeSection === 'training' ? styles.sectionTabBtnActive : ''}`}
                >
                  1. Training
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('minor')}
                  className={`${styles.sectionTabBtn} ${activeSection === 'minor' ? styles.sectionTabBtnActive : ''}`}
                >
                  2. Minor Project
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('major')}
                  className={`${styles.sectionTabBtn} ${activeSection === 'major' ? styles.sectionTabBtnActive : ''}`}
                >
                  3. Major Project
                </button>
              </div>
            )}

            {/* Live Class Notification inside Selected Section */}
            {(() => {
              const liveInSec = isInternship
                ? getSectionLiveSession(activeSection)
                : liveSessions.find(
                    (s) =>
                      (s.courseId === activeCourse.id || s.courseId === activeCourse.slug) &&
                      (s.status === 'live' || s.status === 'scheduled')
                  );

              if (!liveInSec) return null;

              if (liveInSec.status === 'live') {
                return (
                  <div className={styles.sectionLiveBanner}>
                    <div>
                      <span className={styles.liveBadgeSmall}>Live Now</span>
                      <h5 className={styles.sectionLiveTitle}>{liveInSec.title}</h5>
                    </div>
                    <Link href={`/live/${liveInSec.meetingId}`} className={styles.enterClassroomBtn}>
                      <Video size={13} />
                      <span>Enter Classroom</span>
                    </Link>
                  </div>
                );
              }

              if (liveInSec.status === 'scheduled') {
                return (
                  <div className={styles.sectionScheduledBanner}>
                    <div>
                      <span style={{ fontSize: '11px', fontWeight: 800, color: '#ea580c' }}>Scheduled</span>
                      <h5 style={{ margin: '2px 0 0', fontSize: '12.5px', fontWeight: 700, color: 'var(--brand-deep)' }}>
                        {liveInSec.title}
                      </h5>
                    </div>
                    <div className={styles.waitingPill} title="Classroom unlocks once started">
                      <Clock size={12} />
                      <span>Not Started</span>
                    </div>
                  </div>
                );
              }

              return null;
            })()}

            {/* Video Lessons List */}
            <div className={styles.lessonList}>
              {activeCourse.chapters?.map((chapter, chIdx) => {
                // For internship: filter lessons according to activeSection if multi-chapter, or display clean list
                const isChapterMatch = !isInternship || chIdx === (activeSection === 'training' ? 0 : activeSection === 'minor' ? 1 : 2) || (activeCourse.chapters?.length || 0) === 1;

                if (!isChapterMatch) return null;

                return (
                  <div key={chapter.id || chapter.title || chIdx}>
                    {!isInternship && activeCourse.chapters && activeCourse.chapters.length > 1 && (
                      <div
                        style={{
                          padding: '10px 18px',
                          background: 'var(--bg-soft)',
                          borderBottom: '1px solid var(--border-light)',
                          fontSize: '12px',
                          fontWeight: 800,
                          color: 'var(--text-secondary)',
                          textTransform: 'uppercase',
                        }}
                      >
                        Chapter {chIdx + 1}: {chapter.title}
                      </div>
                    )}

                    {chapter.lessons.map((lesson, lIdx) => {
                      const isActive =
                        currentPlayingLesson?.chapterIdx === chIdx &&
                        currentPlayingLesson?.lessonIdx === lIdx;

                      const isCompleted = completedLessonKeys.has(`${chIdx}-${lIdx}-${lesson.title}`);

                      return (
                        <div
                          key={lesson.id || lesson.title || lIdx}
                          onClick={() =>
                            setCurrentPlayingLesson({
                              chapterIdx: chIdx,
                              lessonIdx: lIdx,
                              lesson,
                            })
                          }
                          className={`${styles.lessonItem} ${isActive ? styles.lessonItemActive : ''}`}
                        >
                          <div className={styles.lessonLeft}>
                            <div className={styles.playIconArea}>
                              {isActive ? <Play size={13} fill="currentColor" /> : isCompleted ? <CheckCircle2 size={16} color="#059669" /> : <PlayCircle size={15} />}
                            </div>
                            <div className={styles.lessonTextCol}>
                              <span className={styles.lessonName}>{lesson.title}</span>
                              <span className={styles.lessonDuration}>{lesson.duration || 'Video Lecture'}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}

export default function WatchPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><BinaryLoadingCircle fullscreen={false} size={42} /></div>}>
      <WatchContent />
    </Suspense>
  );
}
