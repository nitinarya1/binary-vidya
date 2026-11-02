'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import Navbar from '../../components/Navbar';
import styles from './courses.module.css';
import {
  Search,
  BookOpen,
  Layers,
  Video,
  Clock,
  Star,
  ArrowRight,
  Sparkles,
  Filter,
  X,
  PlayCircle,
  Film,
  CheckCircle2,
  ChevronRight,
  LogOut,
  User as UserIcon,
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

interface CourseItem {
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

import Footer from '../../components/Footer';

export default function CoursesPageClient({
  initialCourses,
  initialCategories,
}: {
  initialCourses: CourseItem[];
  initialCategories: string[];
}) {
  const router = useRouter();
  const { user, logout, isLoading: authLoading, isAdmin } = useAuth();

  // Courses arrive pre-rendered from the server; the client only fetches when filters change.
  const [courses, setCourses] = useState<CourseItem[]>(initialCourses);
  const [loading, setLoading] = useState<boolean>(initialCourses.length === 0);
  const [search, setSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [categories, setCategories] = useState<string[]>(initialCategories);

  // Fetch courses from backend
  const fetchCourses = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedCategory !== 'all') params.append('category', selectedCategory);
      if (selectedLevel !== 'all') params.append('level', selectedLevel);
      if (search.trim()) params.append('search', search.trim());

      const url = `/api/courses?${params.toString()}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && Array.isArray(data.courses)) {
        setCourses(data.courses);
        if (data.categories && data.categories.length > 0) {
          setCategories(data.categories);
        }
      }
    } catch (err) {
      console.error('Failed to fetch courses catalog:', err);
    } finally {
      setLoading(false);
    }
  };

  const isFirstLoad = useRef(true);
  useEffect(() => {
    const firstLoad = isFirstLoad.current;
    isFirstLoad.current = false;
    const unfiltered = selectedCategory === 'all' && selectedLevel === 'all' && !search.trim();
    if (firstLoad && unfiltered && initialCourses.length > 0) return;
    const timer = setTimeout(() => {
      fetchCourses();
    }, 250);
    return () => clearTimeout(timer);
  }, [selectedCategory, selectedLevel, search]);

  return (
    <div className={styles.pageContainer}>

      {/* Catalog Hero Banner */}
      <header className={styles.heroSection}>
        <div className={styles.heroContent}>
          <div className={styles.heroBadge}>
            <Sparkles size={14} color="#fb923c" /> Technical Specializations &amp; Tracks
          </div>
          <h1 className={styles.heroTitle}>Master In-Demand Technical Specializations</h1>
          <p className={styles.heroSubtitle}>
            Browse our complete collection of industry-designed masterclasses with multi-chapter video tracks, hands-on architectural codebases, and verified certifications.
          </p>

          {/* Search & Filter Control Bar */}
          <div className={styles.searchBarWrapper}>
            <div className={styles.searchInputBox}>
              <Search size={18} color="#a8a29e" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search courses by title, topic, or instructor (e.g. Next.js, Docker, DSA)..."
                className={styles.searchInput}
              />
              {search && (
                <button onClick={() => setSearch('')} className={styles.clearSearchBtn}>
                  <X size={16} />
                </button>
              )}
            </div>

            <div className={styles.filterDropdownWrapper}>
              <Filter size={16} color="#78716c" />
              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
                className={styles.filterSelect}
              >
                <option value="all">All Difficulty Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className={styles.mainContainer}>
        {/* Category Pills Bar */}
        <div className={styles.categoryPillsRow}>
          <button
            onClick={() => setSelectedCategory('all')}
            className={`${styles.catPill} ${selectedCategory === 'all' ? styles.catPillActive : ''}`}
          >
            All Tracks
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`${styles.catPill} ${selectedCategory === cat ? styles.catPillActive : ''}`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Results Header */}
        <div className={styles.resultsMetaRow}>
          <div>
            <span style={{ fontSize: '14px', fontWeight: 800, color: '#1c1917' }}>
              Showing {courses.length} {courses.length === 1 ? 'Masterclass' : 'Masterclasses'}
            </span>
            {selectedCategory !== 'all' && (
              <span style={{ fontSize: '13px', color: '#78716c', marginLeft: '6px' }}>
                in {selectedCategory}
              </span>
            )}
          </div>

          {(selectedCategory !== 'all' || selectedLevel !== 'all' || search) && (
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSelectedLevel('all');
                setSearch('');
              }}
              className={styles.resetFiltersBtn}
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Courses Grid */}
        {loading ? (
          <div className={styles.coursesGrid}>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className={styles.courseCard} style={{ opacity: 0.6 }}>
                <div style={{ height: '180px', background: '#f5f5f4' }} />
                <div style={{ padding: '24px' }}>
                  <div style={{ height: '14px', width: '35%', background: '#e7e5e4', borderRadius: '4px', marginBottom: '12px' }} />
                  <div style={{ height: '22px', width: '85%', background: '#e7e5e4', borderRadius: '4px', marginBottom: '12px' }} />
                  <div style={{ height: '48px', width: '100%', background: '#fafaf9', borderRadius: '4px', marginBottom: '16px' }} />
                  <div style={{ height: '18px', width: '50%', background: '#e7e5e4', borderRadius: '4px' }} />
                </div>
              </div>
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className={styles.emptyStateCard}>
            <BookOpen size={48} color="#a8a29e" style={{ marginBottom: '14px' }} />
            <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#292524', marginBottom: '6px' }}>
              No matching courses found
            </h3>
            <p style={{ fontSize: '14px', color: '#78716c', maxWidth: '440px', margin: '0 auto 20px' }}>
              We couldn&apos;t find any masterclasses matching your search criteria. Try adjusting your query or filters.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSelectedLevel('all');
                setSearch('');
              }}
              className={styles.catPillActive}
              style={{ padding: '10px 24px', borderRadius: '10px', cursor: 'pointer', border: 'none' }}
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className={styles.coursesGrid}>
            {courses.map((course) => (
              <div
                key={course.id}
                className={styles.courseCard}
                onClick={() => router.push(`/courses/${course.slug || course.id}`)}
                style={{ cursor: 'pointer' }}
              >
                {/* Course Thumbnail */}
                {course.thumbnail ? (
                  <div className={styles.thumbnailWrapper}>
                    <img src={course.thumbnail} loading="lazy" decoding="async" alt={course.title} className={styles.thumbnailImg} />
                  </div>
                ) : (
                  <div className={styles.courseBanner}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div className={styles.categoryTrackBadge}>{course.category}</div>
                      <span className={styles.levelBadge}>{course.level || 'All Levels'}</span>
                    </div>
                    <div style={{ fontSize: '12px', color: '#ffedd5', fontWeight: 600 }}>
                      Guided Projects &amp; Certificate
                    </div>
                  </div>
                )}

                {/* Course Body */}
                <div className={styles.courseBody}>
                  <div className={styles.courseRating}>
                    <Star size={15} fill="#f59e0b" color="#f59e0b" />
                    <span>{course.rating || 4.9}</span>
                    <span style={{ color: '#a8a29e', fontSize: '12px', fontWeight: 500 }}>
                      ({(course.enrolledCount || 150).toLocaleString()} students)
                    </span>
                  </div>

                  <h3 className={styles.courseTitle}>{course.title}</h3>
                  <p className={styles.courseDesc}>{course.description}</p>

                  <div className={styles.instructorInfo}>
                    By <strong>{course.instructor || 'Binary Vidya Faculty'}</strong>
                  </div>

                  {/* Clean Track Metadata - Zero Module/Lecture counts */}
                  <div className={styles.metaRow}>
                    <span className={styles.metaItem}>
                      <Clock size={14} color="#ea580c" />
                      <strong>{course.duration && !course.duration.includes('Lecture') ? course.duration : 'Flexible Track'}</strong>
                    </span>
                    <span>•</span>
                    <span className={styles.metaItem}>
                      <BookOpen size={14} color="#ea580c" />
                      <strong>Verified Certificate</strong>
                    </span>
                  </div>

                  {/* Footer Action */}
                  <div className={styles.courseFooter}>
                    <div>
                      <span className={styles.priceLabel}>Price</span>
                      <div className={styles.priceAmount}>
                        {course.price && course.price > 0 ? `₹${course.price.toLocaleString('en-IN')}` : 'Free Access'}
                      </div>
                    </div>
                    <Link
                      href={`/courses/${course.slug || course.id}/checkout`}
                      className={styles.enrollBtn}
                      onClick={(e) => e.stopPropagation()}
                    >
                      Enroll Now
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Modern Light Mode Footer */}
      <Footer />
    </div>
  );
}
