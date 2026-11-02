import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/db';
import { Lead } from '../../../../lib/models';
import { requireCrmUser } from '../../../../lib/crm-auth';
import { escapeRegex } from '../../../../lib/server-auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireCrmUser(req);
  if (auth instanceof NextResponse) return auth;

  try {
    await connectDB();
    const url = new URL(req.url);
    const status = url.searchParams.get('status');
    const search = url.searchParams.get('search');
    const course = url.searchParams.get('course');
    const college = url.searchParams.get('college');
    const year = url.searchParams.get('year');
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
    const limit = Math.min(200, Math.max(1, parseInt(url.searchParams.get('limit') || '100', 10)));
    const skip = (page - 1) * limit;

    const query: any = {};

    if (status && status !== 'all') {
      query.status = status;
    }

    if (course && course !== 'all') {
      query.course = { $regex: escapeRegex(String(course).trim()), $options: 'i' };
    }

    if (year && year !== 'all') {
      query.year = { $regex: escapeRegex(String(year).trim()), $options: 'i' };
    }

    if (college && college !== 'all') {
      query.collegeName = { $regex: escapeRegex(String(college).trim()), $options: 'i' };
    }

    if (startDate || endDate) {
      const dateFilter: any = {};
      if (startDate) {
        let start: Date;
        if (/^\d{4}-\d{2}-\d{2}$/.test(startDate.trim())) {
          const [y, m, d] = startDate.trim().split('-').map(Number);
          start = new Date(y, m - 1, d, 0, 0, 0, 0);
        } else {
          start = new Date(startDate);
          start.setHours(0, 0, 0, 0);
        }
        if (!isNaN(start.getTime())) {
          dateFilter.$gte = start;
        }
      }
      if (endDate) {
        let end: Date;
        if (/^\d{4}-\d{2}-\d{2}$/.test(endDate.trim())) {
          const [y, m, d] = endDate.trim().split('-').map(Number);
          end = new Date(y, m - 1, d, 23, 59, 59, 999);
        } else {
          end = new Date(endDate);
          end.setHours(23, 59, 59, 999);
        }
        if (!isNaN(end.getTime())) {
          dateFilter.$lte = end;
        }
      }
      if (Object.keys(dateFilter).length > 0) {
        query.createdAt = dateFilter;
      }
    }

    if (search && search.trim()) {
      const s = search.trim();
      query.$or = [
        { name: { $regex: escapeRegex(s), $options: 'i' } },
        { phone: { $regex: escapeRegex(s), $options: 'i' } },
        { email: { $regex: escapeRegex(s), $options: 'i' } },
        { collegeName: { $regex: escapeRegex(s), $options: 'i' } },
        { course: { $regex: escapeRegex(s), $options: 'i' } },
      ];
    }

    const [total, leads, distinctColleges, distinctCourses] = await Promise.all([
      Lead.countDocuments(query),
      Lead.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Lead.distinct('collegeName', { collegeName: { $exists: true, $ne: '' } }),
      Lead.distinct('course', { course: { $exists: true, $ne: '' } }),
    ]);

    return NextResponse.json({
      success: true,
      total,
      page,
      limit,
      leads,
      availableColleges: (distinctColleges || []).filter(Boolean).slice(0, 100),
      availableCourses: (distinctCourses || []).filter(Boolean).slice(0, 100),
    });
  } catch (err: any) {
    console.error('[CRM Leads Direct Error]:', err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireCrmUser(req);
  if (auth instanceof NextResponse) return auth;

  try {
    await connectDB();
    const body = await req.json();
    const {
      name,
      phone,
      email,
      course,
      collegeName,
      year,
      branch,
      source,
      status,
      temperature,
      assignedTo,
      assignedAgentName,
    } = body;

    if (!phone || !phone.trim()) {
      return NextResponse.json({ success: false, message: 'Phone number is required.' }, { status: 400 });
    }

    const cleanPhone = phone.trim().replace(/\D/g, '');
    const newLead = await Lead.create({
      name: name?.trim() || 'New Lead',
      phone: cleanPhone,
      email: email?.trim()?.toLowerCase() || undefined,
      course: course || '',
      collegeName: collegeName || '',
      year: year || '',
      branch: branch || '',
      source: source || 'crm_manual',
      status: status || 'new',
      temperature: temperature || 'warm',
      assignedTo: assignedTo || undefined,
      assignedAgentName: assignedAgentName || undefined,
      statusUpdatedAt: new Date(),
    });

    return NextResponse.json({ success: true, lead: newLead, message: 'Lead added successfully.' });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
