'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext';
import { VideoPlayer } from '../../../components/VideoPlayer';
import BinaryLoadingCircle from '../../../components/BinaryLoadingCircle';
import styles from './watch.module.css';
import { ChevronLeft, ChevronRight, CheckCircle2, Circle, Play } from 'lucide-react';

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
    return <div className={styles.statusScreen}>Loading lessons...</div>;
  }

  if (!activeCourse) {
    return (
      <div className={styles.statusScreen}>
        <h1 className={styles.statusTitle}>Course not found</h1>
        <p className={styles.statusText}>We couldn&apos;t find this course in your enrolments.</p>
        <Link href="/my-learning" className={styles.textLink}>
          <ChevronLeft size={15} /> Back to My learning
        </Link>
      </div>
    );
  }

  const isInternship = activeCourse.type === 'internship';
  const totalLessons = activeCourse.totalLessons || 1;
  const completedCount = completedLessonKeys.size;
  const progressPercent = Math.min(100, Math.round((completedCount / totalLessons) * 100));

  const currentKey = currentPlayingLesson
    ? `${currentPlayingLesson.chapterIdx}-${currentPlayingLesson.lessonIdx}-${currentPlayingLesson.lesson.title}`
    : '';
  const currentDone = currentKey !== '' && completedLessonKeys.has(currentKey);

  const sectionLabel = (key: string) =>
    key === 'training' ? 'Training' : key === 'minor' ? 'Minor project' : 'Major project';

  const liveInSec = isInternship
    ? getSectionLiveSession(activeSection)
    : liveSessions.find(
        (s) =>
          (s.courseId === activeCourse.id || s.courseId === activeCourse.slug) &&
          (s.status === 'live' || s.status === 'scheduled')
      );

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.headerText}>
            <Link href="/my-learning" className={styles.backLink}>
              <ChevronLeft size={15} /> My learning
            </Link>
            <h1 className={styles.courseTitle}>{activeCourse.title}</h1>
            <p className={styles.courseMeta}>
              {activeCourse.instructor}
              {activeCourse.batchName ? ` · ${activeCourse.batchName}` : ''}
            </p>
          </div>

          {activeCourse.certificateId ? (
            <Link href={`/certificates/${activeCourse.certificateId}`} className={styles.primaryBtn} target="_blank">
              View certificate
            </Link>
          ) : progressPercent >= 100 || activeCourse.certificateUnlocked ? (
            <Link href="/my-learning" className={styles.primaryBtn}>
              Get your certificate
            </Link>
          ) : null}
        </div>
      </header>

      <main className={styles.layout}>
        <div className={styles.stageCol}>
          <div className={styles.videoFrame}>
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
              <div className={styles.videoEmpty}>Pick a lesson from the list to start.</div>
            )}
          </div>

          {currentPlayingLesson && (
            <div className={styles.lessonBar}>
              <div className={styles.lessonHead}>
                <p className={styles.lessonContext}>
                  {isInternship ? sectionLabel(activeSection) : `Chapter ${currentPlayingLesson.chapterIdx + 1}`}
                </p>
                <h2 className={styles.lessonTitle}>{currentPlayingLesson.lesson.title}</h2>
              </div>

              <div className={styles.lessonActions}>
                <button
                  type="button"
                  onClick={() =>
                    toggleLessonComplete(
                      currentPlayingLesson.chapterIdx,
                      currentPlayingLesson.lessonIdx,
                      currentPlayingLesson.lesson.title
                    )
                  }
                  className={`${styles.secondaryBtn} ${currentDone ? styles.doneBtn : ''}`}
                  aria-pressed={currentDone}
                >
                  {currentDone ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                  {currentDone ? 'Completed' : 'Mark as complete'}
                </button>

                <div className={styles.stepper}>
                  <button
                    type="button"
                    onClick={handlePrevLesson}
                    disabled={currentPlayingLesson.chapterIdx === 0 && currentPlayingLesson.lessonIdx === 0}
                    className={styles.secondaryBtn}
                  >
                    <ChevronLeft size={16} /> Previous
                  </button>
                  <button type="button" onClick={handleNextLesson} className={styles.primaryBtn}>
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <aside className={styles.sidebar}>
          <div className={styles.panel}>
            <div className={styles.panelHead}>
              <h2 className={styles.panelTitle}>Course content</h2>
              <div className={styles.progress}>
                <div className={styles.progressTrack}>
                  <div className={styles.progressFill} style={{ width: `${progressPercent}%` }} />
                </div>
                <span className={styles.progressText}>
                  {completedCount} of {totalLessons} done
                </span>
              </div>
            </div>

            {isInternship && (
              <div className={styles.tabs} role="tablist">
                {(['training', 'minor', 'major'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={activeSection === key}
                    onClick={() => setActiveSection(key)}
                    className={`${styles.tab} ${activeSection === key ? styles.tabActive : ''}`}
                  >
                    {sectionLabel(key)}
                  </button>
                ))}
              </div>
            )}

            {liveInSec?.status === 'live' && (
              <div className={`${styles.liveRow} ${styles.liveRowOn}`}>
                <div className={styles.liveText}>
                  <span className={styles.liveLabel}>
                    <span className={styles.liveDot} /> Live now
                  </span>
                  <span className={styles.liveTitle}>{liveInSec.title}</span>
                </div>
                <Link href={`/live/${liveInSec.meetingId}`} className={styles.primaryBtnSmall}>
                  Join
                </Link>
              </div>
            )}

            {liveInSec?.status === 'scheduled' && (
              <div className={styles.liveRow}>
                <div className={styles.liveText}>
                  <span className={styles.liveLabelMuted}>Scheduled live class</span>
                  <span className={styles.liveTitle}>{liveInSec.title}</span>
                </div>
                <span className={styles.liveWaiting}>Not started</span>
              </div>
            )}

            <div className={styles.lessonList}>
              {activeCourse.chapters?.map((chapter, chIdx) => {
                // For internships, show only the chapter that matches the selected section.
                const isChapterMatch =
                  !isInternship ||
                  chIdx === (activeSection === 'training' ? 0 : activeSection === 'minor' ? 1 : 2) ||
                  (activeCourse.chapters?.length || 0) === 1;

                if (!isChapterMatch) return null;

                return (
                  <div key={chapter.id || chapter.title || chIdx}>
                    {!isInternship && activeCourse.chapters && activeCourse.chapters.length > 1 && (
                      <h3 className={styles.chapterHead}>
                        <span className={styles.chapterNum}>Chapter {chIdx + 1}</span>
                        {chapter.title}
                      </h3>
                    )}

                    <ol className={styles.lessons}>
                      {chapter.lessons.map((lesson, lIdx) => {
                        const isActive =
                          currentPlayingLesson?.chapterIdx === chIdx &&
                          currentPlayingLesson?.lessonIdx === lIdx;
                        const isCompleted = completedLessonKeys.has(`${chIdx}-${lIdx}-${lesson.title}`);

                        return (
                          <li key={lesson.id || lesson.title || lIdx}>
                            <button
                              type="button"
                              onClick={() =>
                                setCurrentPlayingLesson({
                                  chapterIdx: chIdx,
                                  lessonIdx: lIdx,
                                  lesson,
                                })
                              }
                              className={`${styles.lessonItem} ${isActive ? styles.lessonItemActive : ''}`}
                              aria-current={isActive ? 'true' : undefined}
                            >
                              <span
                                className={`${styles.lessonMarker} ${isCompleted ? styles.lessonMarkerDone : ''}`}
                                aria-hidden="true"
                              >
                                {isActive ? (
                                  <Play size={12} fill="currentColor" />
                                ) : isCompleted ? (
                                  <CheckCircle2 size={16} />
                                ) : (
                                  lIdx + 1
                                )}
                              </span>
                              <span className={styles.lessonText}>
                                <span className={styles.lessonName}>{lesson.title}</span>
                                {lesson.duration && <span className={styles.lessonDuration}>{lesson.duration}</span>}
                              </span>
                              {isCompleted && <span className={styles.srOnly}>(completed)</span>}
                            </button>
                          </li>
                        );
                      })}
                    </ol>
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
    <Suspense
      fallback={
        <div className={styles.statusScreen}>
          <BinaryLoadingCircle fullscreen={false} size={42} />
        </div>
      }
    >
      <WatchContent />
    </Suspense>
  );
}
