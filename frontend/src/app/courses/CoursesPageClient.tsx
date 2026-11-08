'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import Footer from '../../components/Footer';
import styles from './courses.module.css';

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

const formatPrice = (price: number) => (price && price > 0 ? `₹${price.toLocaleString('en-IN')}` : 'Free');

export default function CoursesPageClient({
  initialCourses,
  initialCategories,
}: {
  initialCourses: CourseItem[];
  initialCategories: string[];
}) {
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

  const isFiltered = selectedCategory !== 'all' || selectedLevel !== 'all' || !!search;
  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedLevel('all');
    setSearch('');
  };

  return (
    <div className={styles.page}>
      <main className={styles.wrap}>
        <header className={styles.head}>
          <h1 className={styles.title}>Courses</h1>
          <p className={styles.lead}>
            Self-paced video courses with projects and a certificate you can verify online.
          </p>
        </header>

        <div className={styles.controls}>
          <label className={styles.searchBox}>
            <Search size={17} className={styles.searchIcon} aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses, topics or instructors"
              className={styles.searchInput}
              aria-label="Search courses"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} className={styles.clearBtn} aria-label="Clear search">
                <X size={16} />
              </button>
            )}
          </label>

          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className={styles.select}
            aria-label="Level"
          >
            <option value="all">All levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>

        <nav className={styles.tabs} aria-label="Categories">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`${styles.tab} ${selectedCategory === 'all' ? styles.tabActive : ''}`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              type="button"
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`${styles.tab} ${selectedCategory === cat ? styles.tabActive : ''}`}
            >
              {cat}
            </button>
          ))}
        </nav>

        <div className={styles.resultsRow}>
          <p className={styles.count}>
            {loading ? 'Loading courses…' : `${courses.length} ${courses.length === 1 ? 'course' : 'courses'}`}
            {!loading && selectedCategory !== 'all' && <> in {selectedCategory}</>}
          </p>
          {isFiltered && (
            <button type="button" onClick={resetFilters} className={styles.textBtn}>
              Reset filters
            </button>
          )}
        </div>

        {loading ? (
          <div className={styles.grid} aria-hidden="true">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className={styles.skeleton} />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className={styles.empty}>
            <h2 className={styles.emptyTitle}>No courses match</h2>
            <p className={styles.emptyText}>Try another search term, or clear the filters to see everything.</p>
            {isFiltered && (
              <button type="button" onClick={resetFilters} className={styles.textBtn}>
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <ul className={styles.grid}>
            {courses.map((course) => {
              const duration =
                course.duration && !course.duration.includes('Lecture') ? course.duration : 'Self-paced';
              return (
                <li key={course.id}>
                  <Link href={`/courses/${course.slug || course.id}`} className={styles.card}>
                    <div className={styles.thumb}>
                      {course.thumbnail ? (
                        <img src={course.thumbnail} loading="lazy" decoding="async" alt="" />
                      ) : (
                        <span className={styles.thumbFallback}>{course.category}</span>
                      )}
                    </div>
                    <div className={styles.cardBody}>
                      <p className={styles.cardMeta}>
                        {course.category}
                        {course.level ? ` · ${course.level}` : ''}
                      </p>
                      <h2 className={styles.cardTitle}>{course.title}</h2>
                      <p className={styles.cardDesc}>{course.description}</p>
                      <p className={styles.cardInstructor}>{course.instructor || 'Binary Vidya Faculty'}</p>
                      <div className={styles.cardFoot}>
                        <span className={styles.price}>{formatPrice(course.price)}</span>
                        <span className={styles.duration}>{duration}</span>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <Footer />
    </div>
  );
}
