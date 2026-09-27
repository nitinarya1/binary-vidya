'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext';
import { VideoPlayer } from '../../../components/VideoPlayer';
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
  const courseIdParam = searchParams.get('courseId');

  const { token, isLoading: authLoading } = useAuth();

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

  // 1. Fetch Enrolled Courses
  const fetchEnrolledCourses = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await fetch('/api/enrollments/my-learning', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.courses)) {
        setCourses(data.courses);

        // Find target course
        const target = courseIdParam
          ? data.courses.find((c: EnrolledCourse) => c.id === courseIdParam || c.slug === courseIdParam)
          : data.courses[0];

        if (target) {
          setActiveCourse(target);
          // Set initial lesson
          const firstChapter = target.chapters?.[0];
          if (firstChapter?.lessons?.[0]) {
            setCurrentPlayingLesson({
              chapterIdx: 0,
              lessonIdx: 0,
              lesson: firstChapter.lessons[0],
            });
          }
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
    if (!authLoading && token) {
      fetchEnrolledCourses();
      fetchLiveSessions();

      const timer = setInterval(() => {
        fetchLiveSessions();
      }, 6000);
      return () => clearInterval(timer);
    }
  }, [token, authLoading, courseIdParam]);

  // Load completed lesson keys from localStorage
  useEffect(() => {
    if (activeCourse) {
      try {
        const stored = localStorage.getItem(`bv_progress_${activeCourse.id}`);
        if (stored) {
          setCompletedLessonKeys(new Set(JSON.parse(stored)));
        }
      } catch (err) {}
    }
  }, [activeCourse]);

  // Mark lesson as complete
  const toggleLessonComplete = (chapterIdx: number, lessonIdx: number, lessonTitle: string) => {
    if (!activeCourse) return;
    const key = `${chapterIdx}-${lessonIdx}-${lessonTitle}`;
    setCompletedLessonKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      try {
        localStorage.setItem(`bv_progress_${activeCourse.id}`, JSON.stringify(Array.from(next)));
      } catch (e) {}
      return next;
    });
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
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', color: '#64748b' }}>
        Loading video lectures...
      </div>
    );
  }

  if (!activeCourse) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', padding: '20px' }}>
        <h3 style={{ margin: '0 0 10px', fontSize: '18px', fontWeight: 800 }}>Program Not Found</h3>
        <Link href="/my-learning" style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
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
            <span>Back to LMS</span>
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
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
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
                      : '#64748b',
                    borderColor: completedLessonKeys.has(
                      `${currentPlayingLesson.chapterIdx}-${currentPlayingLesson.lessonIdx}-${currentPlayingLesson.lesson.title}`
                    )
                      ? '#6ee7b7'
                      : '#cbd5e1',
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
                      <span style={{ fontSize: '11px', fontWeight: 800, color: '#2563eb' }}>Scheduled</span>
                      <h5 style={{ margin: '2px 0 0', fontSize: '12.5px', fontWeight: 700, color: '#1e3a8a' }}>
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
                          background: '#f8fafc',
                          borderBottom: '1px solid #f1f5f9',
                          fontSize: '12px',
                          fontWeight: 800,
                          color: '#475569',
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
    <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>}>
      <WatchContent />
    </Suspense>
  );
}
