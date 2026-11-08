'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import styles from './course-detail.module.css';
import BinaryLoadingCircle from '../../../components/BinaryLoadingCircle';
import Footer from '../../../components/Footer';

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

interface CourseData {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  level: string;
  duration: string;
  price: number;
  instructor: string;
  thumbnail?: string;
  tags?: string[];
  chapters?: Chapter[];
  chaptersCount?: number;
  totalLessons?: number;
  rating?: number;
  enrolledCount?: number;
}

const AUDIENCE = [
  {
    title: 'New developers',
    text: 'You want a solid foundation built on how real applications are put together, not short tutorials.',
  },
  {
    title: 'CS and engineering students',
    text: 'You want to close the gap between coursework and what companies ask for at placements.',
  },
  {
    title: 'Working engineers',
    text: 'You are moving to a modern stack, cloud deployment or AI tooling and want a structured path.',
  },
  {
    title: 'Interview candidates',
    text: 'You are preparing for technical interviews, system design rounds and live coding tests.',
  },
];

const INCLUDED = [
  { title: 'Video lessons', text: 'On-demand lessons organised by module, with code walkthroughs.' },
  { title: 'Project code', text: 'Starter templates and complete project repositories you can keep.' },
  { title: 'Certificate', text: 'Issued on completion, with its own verification link for LinkedIn or your CV.' },
  { title: 'Lifetime access', text: 'No deadlines. Later updates to the course are included at no extra cost.' },
  { title: 'Refunds', text: 'Not satisfied? Ask for a full refund within 7 days of purchase.' },
];

export default function CourseDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;

  const [course, setCourse] = useState<CourseData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadCourse() {
      if (!slug) return;
      try {
        setLoading(true);
        const res = await fetch(`/api/courses/${slug}`);
        const data = await res.json();
        if (data.success && data.course) {
          setCourse(data.course);
        } else {
          setErrorMsg(data.message || 'Course not found.');
        }
      } catch (err: any) {
        console.error('Failed to load course details:', err);
        setErrorMsg('We couldn’t load this course. Try again.');
      } finally {
        setLoading(false);
      }
    }
    loadCourse();
  }, [slug]);

  if (loading) {
    return (
      <div className={styles.centered}>
        <BinaryLoadingCircle fullscreen={false} size={42} text="Loading…" />
      </div>
    );
  }

  if (errorMsg || !course) {
    return (
      <div className={styles.wrap}>
        <div className={styles.notFound}>
          <h1 className={styles.notFoundTitle}>Course not found</h1>
          <p className={styles.notFoundText}>{errorMsg || 'This course doesn’t exist or isn’t published yet.'}</p>
          <Link href="/courses" className={styles.primaryBtn}>
            Browse courses
          </Link>
        </div>
      </div>
    );
  }

  const checkoutHref = `/courses/${course.slug || course.id}/checkout`;
  const priceLabel = course.price > 0 ? `₹${course.price.toLocaleString('en-IN')}` : 'Free';
  const chapters = course.chapters || [];
  const moduleCount = chapters.length || course.chaptersCount || 0;
  const duration = course.duration && !course.duration.includes('Lecture') ? course.duration : 'Self-paced';

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link href="/courses">Courses</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">{course.title}</span>
        </nav>

        <div className={styles.layout}>
          <header className={styles.hero}>
            <p className={styles.meta}>
              {course.category}
              {course.level ? ` · ${course.level}` : ''}
            </p>
            <h1 className={styles.title}>{course.title}</h1>
            <p className={styles.lead}>{course.description}</p>

            <dl className={styles.facts}>
              <div>
                <dt>Instructor</dt>
                <dd>{course.instructor || 'Binary Vidya Faculty'}</dd>
              </div>
              <div>
                <dt>Duration</dt>
                <dd>{duration}</dd>
              </div>
              {moduleCount > 0 && (
                <div>
                  <dt>Modules</dt>
                  <dd>{moduleCount}</dd>
                </div>
              )}
              {!!course.enrolledCount && course.enrolledCount > 0 && (
                <div>
                  <dt>Enrolled</dt>
                  <dd>{course.enrolledCount.toLocaleString('en-IN')}</dd>
                </div>
              )}
            </dl>
          </header>

          <aside className={styles.aside}>
            <div className={styles.panel}>
              <div className={styles.thumb}>
                {course.thumbnail ? (
                  <img src={course.thumbnail} alt="" />
                ) : (
                  <span className={styles.thumbFallback}>{course.category}</span>
                )}
              </div>
              <div className={styles.panelBody}>
                <p className={styles.price}>{priceLabel}</p>
                <p className={styles.priceNote}>One-time payment. Lifetime access, project code and a certificate.</p>
                <Link href={checkoutHref} className={`${styles.primaryBtn} ${styles.fullBtn}`}>
                  Enroll now
                </Link>
              </div>
            </div>
          </aside>
          <div className={styles.main}>

            <section className={styles.section} id="curriculum">
              <h2 className={styles.sectionTitle}>Curriculum</h2>
              {chapters.length > 0 ? (
                <>
                  <ol className={styles.modules}>
                    {chapters.map((chapter, chIdx) => (
                      <li key={chapter.id || chIdx} className={styles.module}>
                        <span className={styles.moduleNum}>{chIdx + 1}</span>
                        <div>
                          <h3 className={styles.moduleTitle}>{chapter.title}</h3>
                          {chapter.description && <p className={styles.moduleDesc}>{chapter.description}</p>}
                        </div>
                      </li>
                    ))}
                  </ol>
                  <p className={styles.note}>
                    Video lessons, exercises and project code open in My Learning once you enroll.
                  </p>
                </>
              ) : (
                <p className={styles.note}>The curriculum is being finalised. Every module opens to you when you enroll.</p>
              )}
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Who it’s for</h2>
              <dl className={styles.audience}>
                {AUDIENCE.map((item) => (
                  <div key={item.title}>
                    <dt>{item.title}</dt>
                    <dd>{item.text}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>What’s included</h2>
              <dl className={styles.included}>
                {INCLUDED.map((item) => (
                  <div key={item.title}>
                    <dt>{item.title}</dt>
                    <dd>{item.text}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
