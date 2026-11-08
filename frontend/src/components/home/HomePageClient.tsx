'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import styles from '../../app/home.module.css';
import Footer from '../Footer';
import { HOME_FAQS } from '../../lib/homeFaqs';
import { ArrowRight } from 'lucide-react';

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
  chaptersCount?: number;
  totalLessons?: number;
  rating?: number;
  enrolledCount?: number;
}

const COMPANY_LOGOS = [
  { name: 'Google', logo: '/companies/google.webp' },
  { name: 'Amazon', logo: '/companies/amzon.webp' },
  { name: 'NVIDIA', logo: '/companies/nvidia.webp' },
  { name: 'Adobe', logo: '/companies/adobe.webp' },
  { name: 'Atlassian', logo: '/companies/atlassian.webp' },
  { name: 'Goldman Sachs', logo: '/companies/goldman.webp' },
  { name: 'Uber', logo: '/companies/uber.webp' },
  { name: 'Walmart', logo: '/companies/walmart.webp' },
  { name: 'PayPal', logo: '/companies/paypal.webp' },
  { name: 'Samsung', logo: '/companies/samsung.webp' },
  { name: 'Myntra', logo: '/companies/myntra.webp' },
  { name: 'Intuit', logo: '/companies/intuit.webp' },
];

const STEPS = [
  {
    title: 'Four weeks of live classes',
    desc: 'Saturday and Sunday sessions on HTML, CSS, JavaScript, TypeScript, React and Next.js. Every class is recorded, and there is homework between sessions.',
  },
  {
    title: 'A two-month internship',
    desc: 'You join a small team and build a dashboard, then a full learning platform with payments and video. A mentor reviews your pull requests.',
  },
  {
    title: 'Documents you can show',
    desc: 'You finish with a certificate, an experience letter, a recommendation letter and a transcript, each with an ID that recruiters can check on this site.',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'Weekend classes worked around my final-year exams. In interviews I talked about the Git workflow and code reviews from the internship, and that is what they asked about most.',
    name: 'Ananya Sharma',
    role: 'Frontend Engineer, Flipkart',
  },
  {
    quote:
      'The capstone was the main thing on my resume. Recruiters could check my certificate from the QR code, which saved a round of back and forth.',
    name: 'Rohan Verma',
    role: 'Software Engineer, Razorpay',
  },
  {
    quote: 'I expected small practice apps. Instead we shipped a real project with payments and deployment.',
    name: 'Priya Nair',
    role: 'Full-Stack Developer, Swiggy',
  },
];

const formatINR = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function HomePageClient({
  initialPrograms = [],
  initialCourses = [],
}: {
  initialPrograms?: any[];
  initialCourses?: CourseItem[];
}) {
  const router = useRouter();

  // Programs and courses arrive pre-rendered from the server (refreshed every 60s).
  const [trainingPrograms, setTrainingPrograms] = useState<any[]>(initialPrograms);
  const [courses, setCourses] = useState<CourseItem[]>(initialCourses);
  const [loadingCourses, setLoadingCourses] = useState<boolean>(initialCourses.length === 0);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [categories, setCategories] = useState<string[]>(() =>
    Array.from(new Set(initialCourses.map((c) => c.category).filter(Boolean)))
  );

  const [verifyInput, setVerifyInput] = useState<string>('');
  const [verifyError, setVerifyError] = useState<string>('');

  // The client only fetches what the server didn't provide or a category filter needs.
  const isFirstLoad = useRef(true);
  useEffect(() => {
    const firstLoad = isFirstLoad.current;
    isFirstLoad.current = false;

    async function loadClientData() {
      if (firstLoad && initialPrograms.length === 0) {
        try {
          const res = await fetch('/api/training-internship', { cache: 'no-store' });
          const data = await res.json();
          if (data.success && Array.isArray(data.programs) && data.programs.length > 0) {
            setTrainingPrograms(data.programs);
          }
        } catch (err) {
          console.warn('Background check for training programs:', err);
        }
      }

      if (firstLoad && selectedCategory === 'all' && initialCourses.length > 0) return;
      try {
        setLoadingCourses(true);
        const url =
          selectedCategory === 'all'
            ? '/api/courses'
            : `/api/courses?category=${encodeURIComponent(selectedCategory)}`;
        const res = await fetch(url);
        const data = await res.json();
        if (data.success && Array.isArray(data.courses)) {
          setCourses(data.courses);
          if (data.categories && data.categories.length > 0) setCategories(data.categories);
        }
      } catch (err) {
        console.error('Failed to load courses from backend:', err);
      } finally {
        setLoadingCourses(false);
      }
    }

    loadClientData();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial props are only read on first load
  }, [selectedCategory]);

  const goToCertificate = (id: string) => {
    const cleanId = id.trim();
    if (!cleanId) {
      setVerifyError('Enter the ID printed on the certificate.');
      return;
    }
    setVerifyError('');
    router.push(`/certificates/${encodeURIComponent(cleanId)}`);
  };

  return (
    <div className={styles.page}>
      {/* ============================== HERO ============================== */}
      <section className={styles.hero}>
        <div className={styles.wrap}>
          <div>
            <p className={styles.overline}>By engineers, for engineers · Founded by NITians</p>
            <h1 className={styles.heroTitle}>
              Learn web development on weekends, then do a real internship.
            </h1>
            <p className={styles.heroLead}>
              Binary Vidya is a coding institute from Bengaluru. You spend four weeks in live weekend classes, then
              two months building production projects with a mentor reviewing your code.
            </p>
            <div className={styles.heroActions}>
              <Link href="/training-and-internship" className={styles.btnPrimary}>
                See the programs <ArrowRight size={17} />
              </Link>
              <Link href="/get-counselling" className={styles.textLink}>
                Talk to a mentor first
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ========================= HIRING PARTNERS ========================= */}
      <section className={styles.partners} aria-labelledby="partners-label">
        <div className={styles.wrap}>
          <p id="partners-label" className={styles.partnersLabel}>
            Our students now work at
          </p>
          <ul className={styles.logoRow}>
            {COMPANY_LOGOS.map((c) => (
              <li key={c.name}>
                <img src={c.logo} alt={c.name} className={styles.partnerLogo} loading="lazy" decoding="async" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* =========================== HOW IT WORKS =========================== */}
      <section className={styles.section} id="how-it-works">
        <div className={`${styles.wrap} ${styles.split}`}>
          <div className={styles.splitHead}>
            <h2 className={styles.sectionTitle}>How the program works</h2>
            <p className={styles.sectionLead}>
              Three months from your first class to a finished project you can talk about in interviews.
            </p>
            <Link href="/training-and-internship" className={styles.textLink}>
              Read the full syllabus <ArrowRight size={16} />
            </Link>
          </div>
          <ol className={styles.steps}>
            {STEPS.map((s, i) => (
              <li key={s.title} className={styles.step}>
                <span className={styles.stepNum}>{i + 1}</span>
                <div>
                  <h3 className={styles.stepTitle}>{s.title}</h3>
                  <p className={styles.bodyText}>{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ============================ PROGRAMS ============================ */}
      {trainingPrograms.length > 0 && (
        <section className={`${styles.section} ${styles.sectionAlt}`} id="programs">
          <div className={styles.wrap}>
            <div className={styles.rowHead}>
              <h2 className={styles.sectionTitle}>Training &amp; internship programs</h2>
              <Link href="/training-and-internship" className={styles.textLink}>
                All programs <ArrowRight size={16} />
              </Link>
            </div>

            <div className={styles.cardGrid}>
              {trainingPrograms.slice(0, 6).map((prog) => {
                const trainingPrice = prog.pricing?.trainingPrice ?? 2400;
                const originalPrice = prog.pricing?.originalPrice ?? 7999;
                const programHref = `/training-and-internship?program=${prog.slug || prog.id}#curriculum-deepdive`;

                return (
                  <Link key={prog.id || prog.slug} href={programHref} prefetch={false} className={styles.card}>
                    <span className={styles.cardMedia}>
                      {prog.thumbnail ? (
                        <img src={prog.thumbnail} alt="" loading="lazy" decoding="async" />
                      ) : (
                        <span className={styles.mediaFallback}>{(prog.track || prog.title || 'B')[0]}</span>
                      )}
                    </span>
                    <span className={styles.cardBody}>
                      <span className={styles.cardMeta}>
                        {prog.rawDuration || prog.duration?.total || '2 months + training'}
                      </span>
                      <span className={styles.cardTitle}>{prog.title}</span>
                      <span className={`${styles.cardText} ${styles.clamp2}`}>
                        {prog.subtitle || 'Weekend live classes, a mentored internship and verifiable documents.'}
                      </span>
                      <span className={styles.cardFoot}>
                        <span className={styles.price}>
                          {formatINR(trainingPrice)}
                          {originalPrice > trainingPrice && <s>{formatINR(originalPrice)}</s>}
                        </span>
                        <span className={styles.cardCta}>
                          Details <ArrowRight size={15} />
                        </span>
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ============================= COURSES ============================= */}
      {(loadingCourses || courses.length > 0 || selectedCategory !== 'all') && (
      <section className={styles.section} id="courses">
        <div className={styles.wrap}>
          <div className={styles.rowHead}>
            <div>
              <h2 className={styles.sectionTitle}>Self-paced courses</h2>
              <p className={styles.sectionLead}>Recorded lessons with code you can download. Study whenever suits you.</p>
            </div>
            <Link href="/courses" className={styles.textLink}>
              All courses <ArrowRight size={16} />
            </Link>
          </div>

          {categories.length > 1 && (
            <div className={styles.filters} role="tablist" aria-label="Course categories">
              {['all', ...categories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`${styles.filter} ${selectedCategory === cat ? styles.filterActive : ''}`}
                >
                  {cat === 'all' ? 'All' : cat}
                </button>
              ))}
            </div>
          )}

          {loadingCourses ? (
            <div className={styles.cardGrid}>
              {[0, 1, 2].map((i) => (
                <div key={i} className={`${styles.card} ${styles.skeleton}`} />
              ))}
            </div>
          ) : courses.length === 0 ? (
            <p className={styles.empty}>No courses in this category yet.</p>
          ) : (
            <div className={styles.cardGrid}>
              {courses.slice(0, 6).map((course) => (
                <Link
                  key={course.id}
                  href={`/courses/${course.slug || course.id}`}
                  prefetch={false}
                  className={styles.card}
                >
                  <span className={styles.cardMedia}>
                    {course.thumbnail ? (
                      <img src={course.thumbnail} alt="" loading="lazy" decoding="async" />
                    ) : (
                      <span className={styles.mediaFallback}>{(course.title || 'C')[0]}</span>
                    )}
                  </span>
                  <span className={styles.cardBody}>
                    <span className={styles.cardMeta}>
                      {[course.category, course.level, course.duration].filter(Boolean).join(' · ')}
                    </span>
                    <span className={styles.cardTitle}>{course.title}</span>
                    <span className={`${styles.cardText} ${styles.clamp2}`}>{course.description}</span>
                    <span className={styles.cardFoot}>
                      <span className={styles.price}>{course.price > 0 ? formatINR(course.price) : 'Free'}</span>
                      <span className={styles.cardCta}>
                        View <ArrowRight size={15} />
                      </span>
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
      )}

      {/* =========================== CREDENTIALS =========================== */}
      <section className={`${styles.section} ${styles.sectionAlt}`} id="credentials">
        <div className={`${styles.wrap} ${styles.split}`}>
          <div className={styles.splitHead}>
            <h2 className={styles.sectionTitle}>Check any Binary Vidya certificate</h2>
            <p className={styles.sectionLead}>
              Each document we issue has its own ID and QR code. Enter the ID to see who it belongs to, the
              program and the date it was issued.
            </p>
          </div>
          <div>
            <form
              className={styles.verifyForm}
              onSubmit={(e) => {
                e.preventDefault();
                goToCertificate(verifyInput);
              }}
            >
              <label htmlFor="verify-id" className={styles.verifyLabel}>
                Certificate ID
              </label>
              <div className={styles.verifyRow}>
                <input
                  id="verify-id"
                  type="text"
                  value={verifyInput}
                  onChange={(e) => {
                    setVerifyInput(e.target.value);
                    if (verifyError) setVerifyError('');
                  }}
                  placeholder="BV-CERT-…"
                  className={styles.verifyInput}
                  autoComplete="off"
                />
                <button type="submit" className={styles.btnPrimary}>
                  Verify
                </button>
              </div>
              {verifyError && <p className={styles.verifyError}>{verifyError}</p>}
            </form>
            <ul className={styles.docList}>
              <li>Training completion certificate</li>
              <li>2-month internship experience letter</li>
              <li>Letter of recommendation from your mentor</li>
              <li>Course and project transcript</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ============================ WHO WE ARE ============================ */}
      <section className={styles.section} id="who-we-are">
        <div className={`${styles.wrap} ${styles.split}`}>
          <div className={styles.splitHead}>
            <p className={styles.overline}>Who runs Binary Vidya</p>
            <h2 className={styles.sectionTitle}>By engineers, for engineers.</h2>
          </div>
          <div>
            <p className={styles.bodyText}>
              Binary Vidya was founded by NITians, engineers who studied at National Institutes of Technology and went
              on to write software for a living. We remember how little of what got us hired was taught in class:
              shipping a project end to end, reading someone else&apos;s code, taking a code review without getting
              defensive.
            </p>
            <p className={styles.bodyText} style={{ marginTop: 14 }}>
              So that&apos;s what we teach. Classes are taken by working engineers, internship code is reviewed the way
              it would be at a real company, and every certificate can be checked online.
            </p>
            <p style={{ marginTop: 18, display: 'flex', flexWrap: 'wrap', gap: '10px 22px' }}>
              <Link href="/blog" className={styles.textLink}>
                Read our blog <ArrowRight size={16} />
              </Link>
              <Link href="/faq" className={styles.textLink}>
                All FAQs <ArrowRight size={16} />
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* =========================== TESTIMONIALS =========================== */}
      <section className={styles.section} id="testimonials">
        <div className={styles.wrap}>
          <h2 className={styles.sectionTitle}>From past students</h2>
          <div className={styles.quotes}>
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className={styles.quote}>
                <blockquote>{t.quote}</blockquote>
                <figcaption>
                  <strong>{t.name}</strong>
                  <span>{t.role}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* =============================== FAQ =============================== */}
      <section className={`${styles.section} ${styles.sectionAlt}`} id="faq">
        <div className={`${styles.wrap} ${styles.split}`}>
          <div className={styles.splitHead}>
            <h2 className={styles.sectionTitle}>Common questions</h2>
            <p className={styles.sectionLead}>
              Something else on your mind? Write to{' '}
              <a href="mailto:support@binaryvidya.com" className={styles.inlineLink}>
                support@binaryvidya.com
              </a>{' '}
              or{' '}
              <Link href="/get-counselling" className={styles.inlineLink}>
                book a free call
              </Link>
              .
            </p>
          </div>
          {/* <details> keeps every answer in the HTML, so search engines can read them too. */}
          <div className={styles.faqList}>
            {HOME_FAQS.map((faq, idx) => (
              <details key={faq.q} className={styles.faqItem} open={idx === 0}>
                <summary className={styles.faqQ}>
                  <h3>{faq.q}</h3>
                </summary>
                <p className={styles.faqA}>{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ============================ CLOSING ============================ */}
      <section className={styles.closing}>
        <div className={`${styles.wrap} ${styles.closingInner}`}>
          <h2 className={styles.closingTitle}>The next weekend batch is open.</h2>
          <Link href="/training-and-internship" className={styles.btnPrimary}>
            See the programs <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
