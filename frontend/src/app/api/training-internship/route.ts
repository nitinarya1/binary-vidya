import { NextResponse } from 'next/server';
import { connectDB } from '../../../lib/db';
import { TrainingInternship } from '../../../lib/models';
import { formatSingleProgram } from '../../../lib/programs';
import { FRONTEND_INTERNSHIP_PROGRAM } from '../../../lib/trainingProgramData';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const slug = url.searchParams.get('slug');

    try {
      await connectDB();

      // Retrieve all programs that are not closed
      const dbPrograms = await TrainingInternship.find({
        status: { $ne: 'closed' },
      })
        .sort({ createdAt: -1 })
        .lean();

      const formattedPrograms = (dbPrograms || []).map((p) => formatSingleProgram(p));

      let activeProgram = null;
      if (slug && formattedPrograms.length > 0) {
        activeProgram = formattedPrograms.find(
          (p) => p.slug === slug || p.id === slug
        );
      }
      if (!activeProgram && formattedPrograms.length > 0) {
        activeProgram =
          formattedPrograms.find((p) => /frontend/i.test(p.slug) || /frontend/i.test(p.title)) ||
          formattedPrograms[0];
      }
      if (!activeProgram) {
        activeProgram = formatSingleProgram(FRONTEND_INTERNSHIP_PROGRAM, slug || FRONTEND_INTERNSHIP_PROGRAM.slug);
      }

      return NextResponse.json({
        success: true,
        programs: formattedPrograms.length > 0 ? formattedPrograms : [activeProgram],
        program: activeProgram,
        total: formattedPrograms.length > 0 ? formattedPrograms.length : 1,
      });
    } catch (dbErr) {
      console.warn('[Next.js Training Internship API] MongoDB query error:', dbErr);
      return NextResponse.json({
        success: true,
        programs: [],
        program: null,
        total: 0,
      });
    }
  } catch (error: any) {
    console.error('[Next.js Training Internship GET Error]:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch training and internship programs' },
      { status: 500 }
    );
  }
}
