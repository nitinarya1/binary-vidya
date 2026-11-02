import { connectDB } from './db';
import { TrainingInternship } from './models';
import { FRONTEND_INTERNSHIP_PROGRAM } from './trainingProgramData';
import { programThumbnailUrl } from './thumbnails';

// Shape shared by /api/training-internship and the server-rendered training page.
export function formatSingleProgram(p: any, defaultSlug?: string) {
  const slug = p.slug || defaultSlug || FRONTEND_INTERNSHIP_PROGRAM.slug;
  const trainingPrice = p.trainingPrice !== undefined ? Number(p.trainingPrice) : 2400;
  const originalPrice = p.originalPrice !== undefined ? Number(p.originalPrice) : 7999;
  const internshipPrice = p.internshipPrice !== undefined ? Number(p.internshipPrice) : 0;

  return {
    id: p._id?.toString() || slug,
    slug,
    title: p.title || FRONTEND_INTERNSHIP_PROGRAM.title,
    subtitle: p.subtitle || FRONTEND_INTERNSHIP_PROGRAM.subtitle,
    thumbnail: programThumbnailUrl(p),
    brochureUrl: p.brochureUrl || '',
    brochureName: p.brochureName || '',
    track: p.track || p.domain || 'Software Engineer',
    domain: p.domain || p.track || 'Engineering',
    type: p.type || 'internship',
    mode: p.mode || 'Live Online • Weekend Classes',
    schedule: p.schedule || {
      badge: 'Weekend Live Batches',
      days: 'Every Saturday & Sunday',
      timings: 'Live Interactive Sessions + 24/7 Session Recordings',
      flexibility: 'Specially crafted for College Students & Working Professionals',
    },
    duration: p.durations || {
      total: p.duration || '2 Months Internship + Training',
      trainingWeeks: '4 Weeks Intensive Live Training',
      internshipWeeks: '2 Months Hands-on Industrial Internship',
    },
    rawDuration: p.duration || '2 Months Internship + Training',
    pricing: {
      trainingPrice,
      originalPrice,
      discountPercentage: Math.round((1 - (trainingPrice / (originalPrice || 7999))) * 100) || 70,
      internshipPrice,
      internshipStatusText:
        internshipPrice === 0
          ? '100% Free of Cost (Bundled with Training)'
          : `₹${internshipPrice.toLocaleString('en-IN')}`,
      currency: 'INR',
      currencySymbol: '₹',
    },
    sections: p.sections && p.sections.length > 0 ? p.sections : FRONTEND_INTERNSHIP_PROGRAM.sections,
    credentials:
      p.credentials && p.credentials.length > 0 ? p.credentials : FRONTEND_INTERNSHIP_PROGRAM.credentials,
    highlights:
      p.perks && p.perks.length > 0
        ? p.perks
        : (FRONTEND_INTERNSHIP_PROGRAM as any).benefits || [],
    eligibility: p.eligibility || 'College Students, Freshers & Working Professionals',
    deadline: p.deadline || 'Enrollment Open',
    status: p.status || 'open',
    applicantsCount: p.applicantsCount || 0,
    createdAt: p.createdAt,
  };
}

// Open programs, newest first, in the public shape. Falls back to the built-in
// frontend program when the database has none. Returns [] if the DB is unreachable,
// so the page can still fetch on the client.
export async function getPublicPrograms(): Promise<any[]> {
  try {
    await connectDB();
    const dbPrograms = await TrainingInternship.find({ status: { $ne: 'closed' } })
      .sort({ createdAt: -1 })
      .lean();
    const formatted = (dbPrograms || []).map((p) => formatSingleProgram(p));
    if (formatted.length > 0) return JSON.parse(JSON.stringify(formatted));
    return [formatSingleProgram(FRONTEND_INTERNSHIP_PROGRAM, FRONTEND_INTERNSHIP_PROGRAM.slug)];
  } catch (err) {
    console.warn('[getPublicPrograms] MongoDB query error:', err);
    return [];
  }
}
