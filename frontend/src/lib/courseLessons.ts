import { Course, TrainingInternship } from './models';

// Shared by My Learning, progress tracking and certificate issuing so they all agree on
// which lessons a course has. A lesson's key is `${chapterIndex}-${lessonIndex}-${title}`,
// the same key the video player uses when a student marks a lesson complete.

export function buildInternshipChapters(internshipDoc?: any) {
  if (Array.isArray(internshipDoc?.sections) && internshipDoc.sections.length > 0) {
    return internshipDoc.sections.map((sec: any, secIdx: number) => {
      const secTitle = sec.title || `Section ${secIdx + 1}: ${sec.tagline || 'Industrial Training'}`;
      const secDesc = sec.description || sec.tagline || '';
      const rawModules = Array.isArray(sec.modules) ? sec.modules : [];
      const lessons = rawModules.map((m: any, mIdx: number) => ({
        id: `sec-${secIdx}-mod-${mIdx}`,
        title: m.title || `Module ${m.moduleNumber || mIdx + 1}`,
        videoUrl: m.videoUrl || '',
        duration: m.duration || '2 Hours',
        thumbnail: internshipDoc?.thumbnail || '',
        description: Array.isArray(m.topics) ? m.topics.join(' • ') : (m.description || ''),
      }));
      return {
        id: `chapter-sec-${secIdx}`,
        title: secTitle,
        description: secDesc,
        lessons: lessons.length > 0 ? lessons : [
          {
            id: `sec-${secIdx}-default`,
            title: `${secTitle} - Session Lecture`,
            videoUrl: '',
            duration: '2 Hours',
            description: secDesc,
          },
        ],
      };
    });
  }

  return [
    {
      title: 'Section 1: Intensive Frontend Engineering Training (Weekend Classes)',
      description: 'Core HTML5/CSS3, JavaScript ES6+, TypeScript, React 18, and Next.js 14 App Router',
      lessons: [
        { title: 'Module 1.1: Semantic HTML5, CSS3 & Responsive Architecture', videoUrl: '', duration: '2 Hours' },
        { title: 'Module 1.2: Modern JavaScript (ES6+) & Asynchronous Mastery', videoUrl: '', duration: '2.5 Hours' },
        { title: 'Module 1.3: TypeScript for Scalable Frontend Systems', videoUrl: '', duration: '2 Hours' },
        { title: 'Module 1.4: React 18+ Mastery & State Architecture', videoUrl: '', duration: '3 Hours' },
        { title: 'Module 1.5: Next.js 14 App Router & Full-Stack Capabilities', videoUrl: '', duration: '3 Hours' },
        { title: 'Module 1.6: Developer Tooling, Git & Cloud Deployment', videoUrl: '', duration: '1.5 Hours' },
      ],
    },
    {
      title: 'Section 2: Production Minor Project (SaaS Pulse Dashboard)',
      description: 'SaaS Analytics Dashboard & Modular Design System Kit',
      lessons: [
        { title: 'Minor Project Kickoff & Architecture Setup', videoUrl: '', duration: '1 Hour' },
        { title: 'Building Analytics Widgets & Recharts Integration', videoUrl: '', duration: '2 Hours' },
        { title: 'Theme Switcher, Mobile Navigation & Code Review', videoUrl: '', duration: '1.5 Hours' },
      ],
    },
    {
      title: 'Section 3: Enterprise Major Project (Binary Studio Platform)',
      description: 'Full-Scale Commercial Application with Auth, Video Streaming & Razorpay',
      lessons: [
        { title: 'Major Capstone Architecture & System Design', videoUrl: '', duration: '2 Hours' },
        { title: 'Authentication, REST APIs & Video Player Integration', videoUrl: '', duration: '3 Hours' },
        { title: 'Payment Gateway Integration & Production Deployment', videoUrl: '', duration: '2.5 Hours' },
      ],
    },
  ];
}

const isObjectId = (v: string) => /^[0-9a-fA-F]{24}$/.test(v);

export function lessonKeysFromChapters(chapters: any[]): string[] {
  const keys: string[] = [];
  (chapters || []).forEach((ch: any, ci: number) => {
    (Array.isArray(ch?.lessons) ? ch.lessons : []).forEach((l: any, li: number) => {
      keys.push(`${ci}-${li}-${l?.title ?? ''}`);
    });
  });
  return keys;
}

/** The lesson keys for an enrolled course or internship id/slug, or null if not found. */
export async function lessonKeysFor(courseId: string): Promise<string[] | null> {
  const or: any[] = [{ slug: courseId }];
  if (isObjectId(courseId)) or.push({ _id: courseId });

  const course: any = await Course.findOne({ $or: or }).lean();
  if (course) return lessonKeysFromChapters(Array.isArray(course.chapters) ? course.chapters : []);

  const internship: any = await TrainingInternship.findOne({ $or: or }).lean();
  if (internship) return lessonKeysFromChapters(buildInternshipChapters(internship));

  // Older internship enrolments were stored under a descriptive key, not an id.
  const lower = courseId.toLowerCase();
  if (lower.includes('internship') || lower.includes('training')) {
    const fallback: any = await TrainingInternship.findOne({ status: { $ne: 'closed' } }).lean();
    return lessonKeysFromChapters(buildInternshipChapters(fallback));
  }
  return null;
}
