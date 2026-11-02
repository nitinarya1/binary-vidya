'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import styles from '../../app/home.module.css';
import Footer from '../Footer';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileCheck2,
  GraduationCap,
  Layers,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';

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
  { name: 'Samsung', logo: '/companies/samsung.webp' },
  { name: 'Walmart', logo: '/companies/walmart.webp' },
  { name: 'PayPal', logo: '/companies/paypal.webp' },
  { name: 'Nutanix', logo: '/companies/nutanix.webp' },
  { name: 'Intuit', logo: '/companies/intuit.webp' },
  { name: 'Flipkart', logo: '/companies/flipkart.webp' },
  { name: 'Paytm', logo: '/companies/paytm.webp' },
  { name: 'Myntra', logo: '/companies/myntra.webp' },
  { name: 'Ola', logo: '/companies/ola.webp' },
  { name: 'ClearTax', logo: '/companies/cleartax.webp' },
  { name: 'Mindtickle', logo: '/companies/mindtickle.webp' },
  { name: 'Capillary', logo: '/companies/capillary.webp' },
  { name: 'Media.net', logo: '/companies/media.webp' },
  { name: 'Zeta', logo: '/companies/zeta.webp' },
  { name: 'Dgraph', logo: '/companies/dgraph.webp' },
  { name: 'Wakefit', logo: '/companies/wakefit.webp' },
  { name: 'Pazcare', logo: '/companies/64895ffa7442a2bef79ee408_pazcare-logo-text.svg' },
];

const SAMPLE_CERT_IDS = ['BV-CERT-FRONTEND-2026', 'BV-CERT-FULLSTACK-9842', 'BV-CERT-DEVOPS-5120', 'BV-CERT-AI-3301'];

const CURRICULUM = [
  {
    step: '01',
    tag: 'Intensive Live Training',
    title: 'Frontend Engineering Mastery',
    desc: 'Weekend live cohorts covering semantic HTML5, CSS Grid/Flexbox, the ES6+ event loop, TypeScript and Next.js 14 App Router architecture.',
    points: ['Responsive layouts & CSS variables', 'Async/await & REST API integration', 'Server Components & SSR optimisation'],
  },
  {
    step: '02',
    tag: 'Minor Project',
    title: 'Dynamic SaaS Dashboard',
    desc: 'Build an end-to-end analytics dashboard with role-based auth, client-side caching, theming and real-time state management.',
    points: ['Modular React components in TypeScript', 'Real-time filtering, pagination & search', 'Git branching & pull-request reviews'],
  },
  {
    step: '03',
    tag: 'Major Capstone',
    title: 'Cloud LMS & AI Platform',
    desc: 'Ship a production-ready learning platform with Razorpay payments, video pipelines and cloud database indexing.',
    points: ['Production payment gateway', 'Streaming player with progress tracking', 'Cloud production deployment'],
  },
];

const CREDENTIALS = [
  { icon: Award, title: 'Training Completion Certificate', desc: 'Validates mastery of the full curriculum, lab assignments and weekend workshops.' },
  { icon: Briefcase, title: '2-Month Internship Experience Letter', desc: 'Proof of industrial internship, agile workflow contributions and team code reviews.' },
  { icon: FileCheck2, title: 'Letter of Recommendation', desc: 'Signed by lead mentors, highlighting code quality and problem-solving ability.' },
  { icon: ShieldCheck, title: 'Course & Project Transcript', desc: 'Minor and major capstone projects, Git metrics and module evaluations.' },
];

const TESTIMONIALS = [
  {
    quote: 'The weekend classes fit perfectly into my final-year schedule. The internship gave me real production Git workflow experience that impressed my interviewers at Flipkart.',
    name: 'Ananya Sharma',
    role: 'Frontend Engineer · Flipkart',
  },
  {
    quote: 'The four credentials with instant QR verification made my resume stand out. The mentor-led capstone helped me land a 12 LPA SDE offer before graduation.',
    name: 'Rohan Verma',
    role: 'Software Engineer · Razorpay',
  },
  {
    quote: 'Getting the 2-month internship free with the ₹2,400 training fee was unbeatable. You build actual production code, not basic todo apps.',
    name: 'Priya Nair',
    role: 'Full-Stack Developer · Swiggy',
  },
];

const FAQS = [
  {
    q: 'When are the live classes conducted for the Training & Internship program?',
    a: 'Classes are held on weekends (every Saturday and Sunday) so they never clash with college exams or working hours. Every live session is also recorded in HD and available 24/7 in your dashboard.',
  },
  {
    q: 'Is the 2-Month Industrial Internship really free of cost?',
    a: 'Yes. The 2-month industrial internship is bundled free (₹0) with the training tuition (₹2,400). You get full industrial mentorship, code reviews and live production experience at no extra charge.',
  },
  {
    q: 'What official credentials do I receive on completion?',
    a: 'Four verifiable credentials: a Training Completion Certificate, a 2-Month Internship Experience Letter, a Letter of Recommendation (LOR), and a Course & Project Transcript.',
  },
  {
    q: 'How does certificate verification work?',
    a: 'Every certificate and experience letter carries a unique tamper-proof ID (for example BV-CERT-FRONTEND-2026) and a QR code. Recruiters can verify authenticity instantly by entering the ID on our verification portal.',
  },
  {
    q: 'Which payment modes are supported?',
    a: 'Payments run on Razorpay and support UPI (Google Pay, PhonePe, Paytm), credit and debit cards (Visa, Mastercard, RuPay), net banking from 50+ banks, and wallets.',
  },
  {
    q: 'Can I apply for careers and mentor roles at Binary Vidya?',
    a: 'Absolutely. We are growing our mentor network and engineering team. See the open roles on the Careers page and apply directly.',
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
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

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
      setVerifyError('Please enter a valid Certificate ID');
      return;
    }
    setVerifyError('');
    router.push(`/certificates/${encodeURIComponent(cleanId)}`);
  };

  return (
    <div className={styles.page}>
      {/* ============================== HERO ============================== */}
      <section className={styles.hero}>
        <div className={styles.heroBackdrop} aria-hidden="true" />
        <div className={`${styles.wrap} ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}>
              <span className={styles.liveDot} /> New weekend cohorts are enrolling
            </span>
            <h1 className={styles.heroTitle}>
              Learn to build.
              <br />
              <span className={styles.gradientText}>Get hired.</span>
            </h1>
            <p className={styles.heroLead}>
              Industry-aligned engineering training, hands-on masterclasses and a verified 2-month industrial
              internship, taught live on weekends by engineers from top product companies.
            </p>
            <div className={styles.heroActions}>
              <Link href="/training-and-internship" className={styles.btnPrimary}>
                Explore internships <ArrowRight size={18} />
              </Link>
              <a href="#courses" className={styles.btnGhost}>
                <BookOpen size={18} /> Browse courses
              </a>
            </div>
            <ul className={styles.heroTrust}>
              <li>
                <Star size={16} fill="#f59e0b" color="#f59e0b" /> 4.9/5 student rating
              </li>
              <li>
                <ShieldCheck size={16} /> ISO 9001:2015 certified
              </li>
              <li>
                <Briefcase size={16} /> Experience letter included
              </li>
            </ul>
          </div>

          {/* Code-editor illustration drawn in CSS: no image or video to download */}
          <div className={styles.heroVisual} aria-hidden="true">
            <div className={styles.editor}>
              <div className={styles.editorBar}>
                <span />
                <span />
                <span />
                <em>capstone-project — zsh</em>
              </div>
              <pre className={styles.editorBody}>
                <code>
                  <span className={styles.cMuted}>$</span> git push origin main{'\n'}
                  <span className={styles.cMuted}>$</span> npm run build{'\n'}
                  <span className={styles.cOk}>✓</span> Compiled successfully{'\n'}
                  <span className={styles.cOk}>✓</span> 42 tests passed{'\n'}
                  <span className={styles.cAccent}>→</span> Deploying to production…{'\n'}
                  <span className={styles.cOk}>✓</span> Live at <span className={styles.cAccent}>your-portfolio.dev</span>
                  <span className={styles.caret} />
                </code>
              </pre>
            </div>
            <div className={`${styles.floatCard} ${styles.floatTop}`}>
              <span className={styles.floatIcon}>
                <Rocket size={18} />
              </span>
              <div>
                <strong>₹12.5 LPA</strong>
                <span>average package</span>
              </div>
            </div>
            <div className={`${styles.floatCard} ${styles.floatBottom}`}>
              <span className={`${styles.floatIcon} ${styles.floatIconGreen}`}>
                <CheckCircle2 size={18} />
              </span>
              <div>
                <strong>89%</strong>
                <span>first-round offer rate</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================= HIRING PARTNERS ========================= */}
      <section className={styles.partners} id="partners">
        <p className={styles.partnersLabel}>
          <Building2 size={15} /> Our interns work at 24+ global tech companies
        </p>
        <div className={styles.marquee}>
          <div className={styles.marqueeTrack}>
            {[...COMPANY_LOGOS, ...COMPANY_LOGOS].map((c, i) => (
              <img
                key={`${c.name}-${i}`}
                src={c.logo}
                alt={i < COMPANY_LOGOS.length ? c.name : ''}
                className={styles.partnerLogo}
                loading="lazy"
                decoding="async"
              />
            ))}
          </div>
        </div>
      </section>

      {/* ============================ PROGRAMS ============================ */}
      {trainingPrograms.length > 0 && (
        <section className={styles.section} id="programs">
          <div className={styles.wrap}>
            <header className={styles.sectionHead}>
              <span className={styles.kicker}>
                <GraduationCap size={15} /> Live cohorts
              </span>
              <h2 className={styles.sectionTitle}>Flagship engineering programs</h2>
              <p className={styles.sectionLead}>
                Live weekend sessions, real industry projects and verified internship credentials.
              </p>
            </header>

            <div className={styles.programGrid} data-reveal-stagger>
              {trainingPrograms.slice(0, 6).map((prog) => {
                const trainingPrice = prog.pricing?.trainingPrice ?? 2400;
                const originalPrice = prog.pricing?.originalPrice ?? 7999;
                const discountPct =
                  prog.pricing?.discountPercentage || Math.round((1 - trainingPrice / originalPrice) * 100) || 70;
                const programHref = `/training-and-internship?program=${prog.slug || prog.id}#curriculum-deepdive`;

                return (
                  <article key={prog.id || prog.slug} className={styles.programCard}>
                    <Link href={programHref} prefetch={false} className={styles.programMedia}>
                      {prog.thumbnail ? (
                        <img src={prog.thumbnail} alt={prog.title} loading="lazy" decoding="async" />
                      ) : (
                        <span className={styles.mediaFallback}>
                          <GraduationCap size={34} />
                        </span>
                      )}
                      {discountPct > 0 && <span className={styles.discountTag}>{discountPct}% off</span>}
                    </Link>
                    <div className={styles.programBody}>
                      <h3 className={styles.cardTitle}>
                        <Link href={programHref} prefetch={false}>{prog.title}</Link>
                      </h3>
                      <p className={`${styles.cardText} ${styles.clamp3}`}>
                        {prog.subtitle ||
                          'Mentor-led weekend live sessions, capstone projects and verified credentials.'}
                      </p>
                      <div className={styles.chips}>
                        <span className={styles.chip}>
                          <Calendar size={13} /> {prog.schedule?.badge || 'Weekend live classes'}
                        </span>
                        <span className={styles.chip}>
                          <Clock size={13} /> {prog.rawDuration || prog.duration?.total || '2 months + training'}
                        </span>
                      </div>
                      <div className={styles.programFoot}>
                        <div className={styles.price}>
                          <strong>{formatINR(trainingPrice)}</strong>
                          {originalPrice > trainingPrice && <s>{formatINR(originalPrice)}</s>}
                        </div>
                        <div className={styles.cardActions}>
                          {prog.brochureUrl ? (
                            <a
                              href={prog.brochureUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.btnSmallGhost}
                            >
                              Brochure
                            </a>
                          ) : (
                            <Link href={programHref} prefetch={false} className={styles.btnSmallGhost}>
                              Syllabus
                            </Link>
                          )}
                          <Link
                            href={`/training-and-internship/checkout?slug=${prog.slug || prog.id}`}
                            prefetch={false}
                            className={styles.btnSmall}
                          >
                            <Zap size={14} /> Enroll
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className={styles.centerAction}>
              <Link href="/training-and-internship" className={styles.btnGhost}>
                View all programs <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* =========================== CURRICULUM =========================== */}
      <section className={`${styles.section} ${styles.sectionTinted}`} id="curriculum">
        <div className={styles.wrap}>
          <header className={styles.sectionHead}>
            <span className={styles.kicker}>
              <Layers size={15} /> Train → Build → Ship
            </span>
            <h2 className={styles.sectionTitle}>A curriculum built like a real job</h2>
            <p className={styles.sectionLead}>
              Designed by senior engineers from top product firms, from foundations to production deployments.
            </p>
          </header>

          <ol className={styles.steps} data-reveal-stagger>
            {CURRICULUM.map((item) => (
              <li key={item.step} className={styles.stepCard}>
                <span className={styles.stepNum}>{item.step}</span>
                <span className={styles.stepTag}>{item.tag}</span>
                <h3 className={styles.cardTitle}>{item.title}</h3>
                <p className={styles.cardText}>{item.desc}</p>
                <ul className={styles.checkList}>
                  {item.points.map((p) => (
                    <li key={p}>
                      <Check size={16} /> {p}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>

          <div className={styles.centerAction}>
            <Link href="/training-and-internship" className={styles.btnPrimary}>
              See the full syllabus <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* ============================= COURSES ============================= */}
      <section className={styles.section} id="courses">
        <div className={styles.wrap}>
          <header className={styles.sectionHead}>
            <span className={styles.kicker}>
              <BookOpen size={15} /> Self-paced
            </span>
            <h2 className={styles.sectionTitle}>Masterclasses &amp; video courses</h2>
            <p className={styles.sectionLead}>
              HD chapters, downloadable code and verifiable certificates, learn at your own pace.
            </p>
          </header>

          {categories.length > 0 && (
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
                  {cat === 'all' ? 'All courses' : cat}
                </button>
              ))}
            </div>
          )}

          {loadingCourses ? (
            <div className={styles.courseGrid} data-reveal-stagger>
              {[0, 1, 2].map((i) => (
                <div key={i} className={`${styles.courseCard} ${styles.skeleton}`} />
              ))}
            </div>
          ) : courses.length === 0 ? (
            <p className={styles.empty}>No courses found in this category yet.</p>
          ) : (
            <div className={styles.courseGrid} data-reveal-stagger>
              {courses.map((course) => {
                const href = `/courses/${course.slug || course.id}`;
                return (
                  <Link key={course.id} href={href} prefetch={false} className={styles.courseCard}>
                    <span className={styles.courseMedia}>
                      {course.thumbnail ? (
                        <img src={course.thumbnail} alt={course.title} loading="lazy" decoding="async" />
                      ) : (
                        <span className={styles.mediaFallback}>
                          <BookOpen size={30} />
                        </span>
                      )}
                      <span className={styles.levelTag}>{course.level}</span>
                    </span>
                    <span className={styles.courseBody}>
                      <span className={styles.courseCategory}>{course.category}</span>
                      <span className={styles.cardTitle}>{course.title}</span>
                      <span className={`${styles.cardText} ${styles.clamp2}`}>{course.description}</span>
                      <span className={styles.courseFoot}>
                        <span className={styles.courseMeta}>
                          <Clock size={14} /> {course.duration || 'Flexible'}
                          <Star size={14} fill="#f59e0b" color="#f59e0b" /> {course.rating || 4.9}
                        </span>
                        <strong className={styles.coursePrice}>{formatINR(course.price)}</strong>
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* =========================== CREDENTIALS =========================== */}
      <section className={`${styles.section} ${styles.sectionTinted}`} id="credentials">
        <div className={`${styles.wrap} ${styles.credGrid}`}>
          <div>
            <span className={styles.kicker}>
              <Award size={15} /> Career security
            </span>
            <h2 className={styles.sectionTitle}>4 official credentials, verifiable in seconds</h2>
            <p className={styles.sectionLead}>
              Every certificate carries a tamper-proof ID and QR code that recruiters can check instantly.
            </p>

            <form
              className={styles.verifyCard}
              onSubmit={(e) => {
                e.preventDefault();
                goToCertificate(verifyInput);
              }}
            >
              <label htmlFor="verify-id" className={styles.verifyLabel}>
                <ShieldCheck size={18} /> Verify a credential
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
                  placeholder="e.g. BV-CERT-FRONTEND-2026"
                  className={styles.verifyInput}
                />
                <button type="submit" className={styles.btnPrimary}>
                  <Search size={17} /> Verify
                </button>
              </div>
              {verifyError && <p className={styles.verifyError}>{verifyError}</p>}
              <div className={styles.sampleRow}>
                <span>Try:</span>
                {SAMPLE_CERT_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={styles.sampleBtn}
                    onClick={() => {
                      setVerifyInput(id);
                      goToCertificate(id);
                    }}
                  >
                    {id}
                  </button>
                ))}
              </div>
            </form>
          </div>

          <ul className={styles.credList} data-reveal-stagger>
            {CREDENTIALS.map(({ icon: Icon, title, desc }, i) => (
              <li key={title} className={styles.credItem}>
                <span className={styles.credIcon}>
                  <Icon size={22} />
                </span>
                <div>
                  <span className={styles.credIndex}>Credential {i + 1}</span>
                  <h3 className={styles.credTitle}>{title}</h3>
                  <p className={styles.cardText}>{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* =========================== TESTIMONIALS =========================== */}
      <section className={styles.section} id="testimonials">
        <div className={styles.wrap}>
          <header className={styles.sectionHead}>
            <span className={styles.kicker}>
              <Star size={15} /> Student stories
            </span>
            <h2 className={styles.sectionTitle}>Loved by ambitious engineers across India</h2>
          </header>
          <div className={styles.quoteGrid} data-reveal-stagger>
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className={styles.quoteCard}>
                <div className={styles.stars} aria-label="5 out of 5 stars">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Star key={i} size={15} fill="#f59e0b" color="#f59e0b" />
                  ))}
                </div>
                <blockquote>&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption>
                  <span className={styles.avatar}>{t.name[0]}</span>
                  <span>
                    <strong>{t.name}</strong>
                    <span>{t.role}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* =============================== FAQ =============================== */}
      <section className={`${styles.section} ${styles.sectionTinted}`} id="faq">
        <div className={`${styles.wrap} ${styles.faqGrid}`}>
          <header className={styles.faqHead}>
            <span className={styles.kicker}>
              <CheckCircle2 size={15} /> FAQ
            </span>
            <h2 className={styles.sectionTitle}>Questions, answered</h2>
            <p className={styles.sectionLead}>
              Everything about the programs, internship, certificates and payments. Still curious?{' '}
              <Link href="/get-counselling" className={styles.inlineLink}>
                Talk to a counsellor
              </Link>
              .
            </p>
          </header>
          <div className={styles.faqList}>
            {FAQS.map((faq, idx) => {
              const open = openFaqIndex === idx;
              return (
                <div key={faq.q} className={`${styles.faqItem} ${open ? styles.faqOpen : ''}`}>
                  <button
                    type="button"
                    className={styles.faqQ}
                    aria-expanded={open}
                    onClick={() => setOpenFaqIndex(open ? null : idx)}
                  >
                    <span>{faq.q}</span>
                    <ChevronDown size={20} className={styles.faqChevron} />
                  </button>
                  {open && <p className={styles.faqA}>{faq.a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================ CTA BAND ============================ */}
      <section className={styles.ctaSection}>
        <div className={`${styles.wrap} ${styles.ctaBand}`}>
          <div>
            <h2 className={styles.ctaTitle}>Start your engineering career this weekend.</h2>
            <p className={styles.ctaLead}>Live classes, a free 2-month internship and 4 verified credentials.</p>
          </div>
          <div className={styles.ctaActions}>
            <Link href="/training-and-internship" className={styles.btnLight}>
              <Sparkles size={18} /> Enroll now
            </Link>
            <Link href="/get-counselling" className={styles.btnOutlineLight}>
              Free counselling
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
