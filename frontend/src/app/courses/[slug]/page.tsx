'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext';
import styles from './course-detail.module.css';
import Navbar from '../../../components/Navbar';
import BinaryLoadingCircle from '../../../components/BinaryLoadingCircle';
import {
  Sparkles,
  Star,
  Clock,
  Layers,
  Video,
  Award,
  CheckCircle2,
  Users,
  ShieldCheck,
  PlayCircle,
  Film,
  ArrowRight,
  ChevronRight,
  Code2,
  Terminal,
  Laptop,
  Briefcase,
  UserCheck,
  Check,
  Share2,
  X,
  Tag,
  BookOpen,
} from 'lucide-react';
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

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug as string;
  const { user } = useAuth();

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
      <div className={styles.container} style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <BinaryLoadingCircle fullscreen={false} size={42} text="Loading…" />
      </div>
    );
  }

  if (errorMsg || !course) {
    return (
      <div className={styles.container}>
        <div style={{ maxWidth: '600px', margin: '80px auto', padding: '40px', background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-light)', textAlign: 'center' }}>
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-main)', marginBottom: '8px' }}>
            Course not found
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>
            {errorMsg || "This course doesn’t exist or isn’t published yet."}
          </p>
          <Link href="/courses" style={{ padding: '10px 20px', borderRadius: '8px', background: '#ea580c', color: '#fff', textDecoration: 'none', fontWeight: 700 }}>
            Browse courses
          </Link>
        </div>
      </div>
    );
  }

  // Calculate pricing & discount
  const originalPrice = Math.round((course.price || 2999) * 2.2);
  const discountPercent = course.price > 0 ? Math.round(((originalPrice - course.price) / originalPrice) * 100) : 100;
  const totalChapters = course.chapters?.length || course.chaptersCount || 1;

  return (
    <div className={styles.container}>

      {/* Breadcrumbs */}
      <div className={styles.breadcrumbBar}>
        <Link href="/" className={styles.breadcrumbLink}>
          Home
        </Link>
        <ChevronRight size={14} />
        <Link href="/courses" className={styles.breadcrumbLink}>
          Courses
        </Link>
        <ChevronRight size={14} />
        <span className={styles.breadcrumbActive}>{course.title}</span>
      </div>

      {/* HERO SECTION */}
      <header className={styles.heroSection}>
        <div className={styles.heroGrid}>
          {/* Left Hero Details */}
          <div>
            <div className={styles.tagRow}>
              <span className={styles.categoryTag}>{course.category}</span>
              <span className={styles.levelTag}>{course.level}</span>
            </div>

            <h1 className={styles.courseTitle}>{course.title}</h1>
            <p className={styles.courseDesc}>{course.description}</p>

            <div className={styles.ratingRow}>
              <div className={styles.starsBox}>
                <Star size={16} fill="#f59e0b" color="#f59e0b" />
                <span>{course.rating || 4.9}</span>
              </div>
              <span>•</span>
              <span>{(course.enrolledCount || 120).toLocaleString()} learners enrolled</span>
              <span>•</span>
              <span style={{ color: '#059669', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <ShieldCheck size={14} /> Verified certificate
              </span>
            </div>

            {/* Instructor Card */}
            <div className={styles.instructorCard}>
              <div className={styles.instructorAvatar}>
                {course.instructor.charAt(0)}
              </div>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                  Lead instructor
                </span>
                <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-main)' }}>
                  {course.instructor}
                </div>
              </div>
            </div>

            {/* Price & Discount Box */}
            <div className={styles.priceBox}>
              <div className={styles.priceRow}>
                <span className={styles.currentPrice}>
                  {course.price > 0 ? `₹${course.price.toLocaleString('en-IN')}` : 'Free'}
                </span>
                {course.price > 0 && (
                  <>
                    <span className={styles.originalPrice}>
                      ₹{originalPrice.toLocaleString('en-IN')}
                    </span>
                    <span className={styles.discountBadge}>
                      {discountPercent}% off • Scholarship pricing
                    </span>
                  </>
                )}
              </div>
              <p style={{ margin: '0 0 16px 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                One-time payment. Includes lifetime access, project code and a digital certificate.
              </p>

              <Link href={`/courses/${course.slug || course.id}/checkout`} className={styles.heroEnrollBtn}>
                Enroll now <ArrowRight size={18} />
              </Link>
            </div>
          </div>

          {/* Right Hero: High-Res Thumbnail Preview Card */}
          <div className={styles.visualCard}>
            <div className={styles.thumbnailContainer}>
              {course.thumbnail ? (
                <img src={course.thumbnail} alt={course.title} className={styles.thumbnailImg} />
              ) : (
                <div className={styles.thumbnailPlaceholder}>
                  <div style={{ textAlign: 'center' }}>
                    <PlayCircle size={52} color="#ffffff" style={{ opacity: 0.9, marginBottom: '8px' }} />
                    <div style={{ fontSize: '16px', fontWeight: 800 }}>{course.category}</div>
                  </div>
                </div>
              )}
            </div>

            <div className={styles.visualHighlights}>
              <div className={styles.highlightItem}>
                <Clock size={16} color="#ea580c" />
                <span>{course.duration} total</span>
              </div>
              <div className={styles.highlightItem}>
                <BookOpen size={16} color="#ea580c" />
                <span>Hands-on, job-ready curriculum</span>
              </div>
              <div className={styles.highlightItem}>
                <Code2 size={16} color="#ea580c" />
                <span>Real-world projects with full code</span>
              </div>
              <div className={styles.highlightItem}>
                <Award size={16} color="#ea580c" />
                <span>Verifiable digital certificate</span>
              </div>
              <div className={styles.highlightItem}>
                <CheckCircle2 size={16} color="#ea580c" />
                <span>Lifetime access, including future updates</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* 1. CURRICULUM SECTION */}
      <section className={styles.contentSection} id="curriculum">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionBadge}>
            <Layers size={14} /> Curriculum
          </div>
          <h2 className={styles.sectionTitle}>What you&apos;ll learn</h2>
          <p className={styles.sectionSubtitle}>
            A step-by-step path from fundamentals to production. Video lessons, exercises and guided code unlock in your student portal when you enroll.
          </p>
        </div>

        {course.chapters && course.chapters.length > 0 ? (
          <div>
            {course.chapters.map((chapter, chIdx) => (
              <div key={chapter.id || chIdx} className={styles.chapterCard}>
                <div className={styles.chapterHeader}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 800, background: '#ea580c', color: '#ffffff', padding: '3px 8px', borderRadius: '6px' }}>
                      Module {chIdx + 1}
                    </span>
                    <strong style={{ fontSize: '15px', color: 'var(--text-main)' }}>{chapter.title}</strong>
                  </div>
                  <span style={{ fontSize: '12px', color: '#059669', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <CheckCircle2 size={13} /> Included
                  </span>
                </div>

                {chapter.description && (
                  <p style={{ margin: '10px 20px', fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                    {chapter.description}
                  </p>
                )}
              </div>
            ))}

            <div style={{ marginTop: '24px', padding: '22px 24px', background: 'var(--bg-soft)', borderRadius: '14px', border: '1.5px dashed var(--border-strong)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'var(--bg-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ea580c' }}>
                  <BookOpen size={22} />
                </div>
                <div>
                  <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-main)' }}>
                    Video lessons &amp; code player
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                    Enroll to unlock every video lesson, exercise, progress tracking and downloadable repository.
                  </div>
                </div>
              </div>
              <Link href={`/courses/${course.slug || course.id}/checkout`} className={styles.heroEnrollBtn} style={{ padding: '10px 22px', fontSize: '13px' }}>
                Unlock videos <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        ) : (
          <div style={{ padding: '32px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: '12px', border: '1px solid var(--border-light)', color: 'var(--text-muted)' }}>
            The curriculum is being finalized. All modules unlock when you enroll.
          </div>
        )}
      </section>

      {/* 2. WHO THIS IS FOR SECTION */}
      <section className={styles.contentSection}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionBadge}>
            <Users size={14} /> Who it&apos;s for
          </div>
          <h2 className={styles.sectionTitle}>Built for learners like you</h2>
          <p className={styles.sectionSubtitle}>
            For anyone who wants real depth and real-world skills, whatever your background.
          </p>
        </div>

        <div className={styles.personaGrid}>
          <div className={styles.personaCard}>
            <div className={styles.personaIconBox}>
              <Terminal size={22} />
            </div>
            <div>
              <h3 style={{ margin: '0 0 6px 0', fontSize: '16px', fontWeight: 800, color: 'var(--text-main)' }}>
                Aspiring developers
              </h3>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Build a solid engineering foundation on real production architecture, not shallow tutorials.
              </p>
            </div>
          </div>

          <div className={styles.personaCard}>
            <div className={styles.personaIconBox}>
              <Laptop size={22} />
            </div>
            <div>
              <h3 style={{ margin: '0 0 6px 0', fontSize: '16px', fontWeight: 800, color: 'var(--text-main)' }}>
                CS &amp; engineering students
              </h3>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Bridge the gap between your textbooks and what companies expect at placements.
              </p>
            </div>
          </div>

          <div className={styles.personaCard}>
            <div className={styles.personaIconBox}>
              <Briefcase size={22} />
            </div>
            <div>
              <h3 style={{ margin: '0 0 6px 0', fontSize: '16px', fontWeight: 800, color: 'var(--text-main)' }}>
                Working engineers
              </h3>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Move to modern stacks, distributed systems, cloud containers or AI pipelines and grow your career faster.
              </p>
            </div>
          </div>

          <div className={styles.personaCard}>
            <div className={styles.personaIconBox}>
              <UserCheck size={22} />
            </div>
            <div>
              <h3 style={{ margin: '0 0 6px 0', fontSize: '16px', fontWeight: 800, color: 'var(--text-main)' }}>
                Product &amp; FAANG candidates
              </h3>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Prepare for technical interviews, system design rounds and live coding assessments.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. WHAT YOU GET SECTION */}
      <section className={styles.contentSection}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionBadge}>
            <Sparkles size={14} /> What&apos;s included
          </div>
          <h2 className={styles.sectionTitle}>Everything you get when you enroll</h2>
          <p className={styles.sectionSubtitle}>
            Everything you need to turn concepts into shipped, production-tested software.
          </p>
        </div>

        <div className={styles.deliverablesGrid}>
          <div className={styles.deliverableCard}>
            <div className={styles.deliverableIcon}>
              <Video size={22} />
            </div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-main)' }}>
              Multi-chapter video courses
            </h3>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
              On-demand HD lessons with bookmarks and code walkthroughs. No fluff.
            </p>
          </div>

          <div className={styles.deliverableCard}>
            <div className={styles.deliverableIcon}>
              <Code2 size={22} />
            </div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-main)' }}>
              Capstone project repositories
            </h3>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
              Clean starter templates and complete GitHub repositories for your portfolio.
            </p>
          </div>

          <div className={styles.deliverableCard}>
            <div className={styles.deliverableIcon}>
              <Award size={22} />
            </div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-main)' }}>
              Verifiable certificate
            </h3>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
              A shareable credential with its own verification link for LinkedIn and your resume.
            </p>
          </div>

          <div className={styles.deliverableCard}>
            <div className={styles.deliverableIcon}>
              <Clock size={22} />
            </div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-main)' }}>
              Lifetime access
            </h3>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
              Learn at your own pace, with no deadlines. Get every future update and lesson at no extra cost.
            </p>
          </div>

          <div className={styles.deliverableCard}>
            <div className={styles.deliverableIcon}>
              <Users size={22} />
            </div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-main)' }}>
              Discord community &amp; mentor Q&amp;A
            </h3>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
              Learn alongside 15,000+ peers, join live hack sessions and get code feedback from experienced mentors.
            </p>
          </div>

          <div className={styles.deliverableCard}>
            <div className={styles.deliverableIcon}>
              <ShieldCheck size={22} />
            </div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-main)' }}>
              Our guarantee
            </h3>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
              Not satisfied? Get a 100% refund within 7 days.
            </p>
          </div>
        </div>
      </section>

      {/* BOTTOM CTA BANNER */}
      <div className={styles.bottomBanner}>
        <div style={{ maxWidth: '640px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '32px', fontWeight: 900, marginBottom: '12px' }}>
            Ready to learn {course.title}?
          </h2>
          <p style={{ fontSize: '15px', color: '#d6d3d1', marginBottom: '28px', lineHeight: 1.6 }}>
            Join thousands of engineers who have grown their careers with Binary Vidya.
          </p>

          <Link
            href={`/courses/${course.slug || course.id}/checkout`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              padding: '16px 36px',
              borderRadius: '12px',
              background: '#ea580c',
              color: '#ffffff',
              fontSize: '16px',
              fontWeight: 800,
              textDecoration: 'none',
              boxShadow: '0 8px 24px rgba(234, 88, 12, 0.4)',
            }}
          >
            Enroll for {course.price > 0 ? `₹${course.price.toLocaleString('en-IN')}` : 'Free'} <ArrowRight size={18} />
          </Link>
        </div>
      </div>

      {/* Modern Light Mode Footer */}
      <Footer />
    </div>
  );
}
