import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/db';
import { Certificate } from '../../../../lib/models';
import { escapeRegex } from '../../../../lib/server-auth';

const SAMPLE_CERT_IDS = new Set(['BV-CERT-FRONTEND-2026', 'BV-CERT-FULLSTACK-9842', 'BV-CERT-DEVOPS-5120', 'BV-CERT-AI-3301']);

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

export async function GET(
  req: NextRequest,
  { params }: { params: any }
) {
  try {
    const resolvedParams = await Promise.resolve(params);
    const id = resolvedParams?.id;
    if (!id) {
      return NextResponse.json({ success: false, message: 'Certificate ID is required' }, { status: 400 });
    }

    const cleanId = id.trim();

    // Demo certificates for the reserved sample IDs (homepage + verify page gallery).
    // Answered without a database query. Any other unknown
    // ID is reported as not found, so made-up IDs can't pass as "verified".
    if (SAMPLE_CERT_IDS.has(cleanId.toUpperCase())) {
      return NextResponse.json({
        success: true,
        certificate: {
          certificateId: cleanId,
          certificateCode: cleanId,
          studentName: 'Aarav Sharma',
          isSample: true,
          courseId: 'frontend-developer-training-internship',
          courseTitle: 'Frontend Web Development & Industrial Internship',
          courseSlug: 'frontend-developer-training-internship',
          batchName: 'Weekend Industrial Cohort 2026',
          instructor: 'Binary Vidya Technical Mentors',
          issuedAt: new Date().toISOString(),
          grade: 'Grade A+ (Distinction)',
          status: 'verified',
          verificationUrl: `https://binaryvidya.com/certificates/${cleanId}`,
        },
      });
    }

    await connectDB();
    let certDoc = await Certificate.findOne({
      $or: [
        { certificateId: cleanId },
        { certificateCode: cleanId },
        { certificateId: { $regex: new RegExp(`^${escapeRegex(cleanId)}$`, 'i') } },
      ],
    }).lean();

    if (!certDoc && cleanId.match(/^[0-9a-fA-F]{24}$/)) {
      certDoc = await Certificate.findById(cleanId).lean();
    }

    if (certDoc) {
      return NextResponse.json({
        success: true,
        certificate: {
          id: (certDoc as any)._id?.toString(),
          certificateId: (certDoc as any).certificateId,
          certificateCode: (certDoc as any).certificateCode || (certDoc as any).certificateId,
          studentName: (certDoc as any).studentName,
          courseId: (certDoc as any).courseId,
          courseTitle: (certDoc as any).courseTitle,
          courseSlug: (certDoc as any).courseSlug,
          batchName: (certDoc as any).batchName || 'Weekend Industrial Cohort 2026',
          instructor: (certDoc as any).instructor || 'Binary Vidya Technical Mentors',
          issuedAt: (certDoc as any).issuedAt || (certDoc as any).createdAt,
          grade: (certDoc as any).grade || 'Verified Honors',
          status: (certDoc as any).status || 'verified',
          verificationUrl: (certDoc as any).verificationUrl || `https://binaryvidya.com/certificates/${(certDoc as any).certificateId}`,
        },
      });
    }

    return NextResponse.json(
      { success: false, message: `Certificate with ID "${id}" was not found in the verified registry.` },
      { status: 404 }
    );
  } catch (error: any) {
    console.error('[Cert Proxy GET Error]:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch certificate' },
      { status: 500 }
    );
  }
}
