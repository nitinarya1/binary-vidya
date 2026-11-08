import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/db';
import { Lead } from '../../../../lib/models';
import { enforce, clientIp, accountKey } from '../../../../lib/rateLimit';

const ALLOWED_SOURCES = ['counselling_page', 'verified_internship_application', 'campus_ambassador'];
// Trims a free-text field and caps its length so the form can't be used to store junk.
const clean = (v: unknown, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const ip = clientIp(req);
    const limitedIp = await enforce([{ key: `leads:ip:${ip}`, limit: 5, windowSeconds: 600 }]);
    if (limitedIp) return limitedIp;

    await connectDB();
    const body = await req.json().catch(() => ({}));

    const {
      name,
      phone,
      email,
      course,
      interest,
      preferredDomain,
      collegeName,
      education,
      branch,
      year,
      source,
      note,
    } = body;

    if (typeof phone !== 'string' || !phone.trim()) {
      return NextResponse.json(
        { success: false, message: 'Phone number is required.' },
        { status: 400 }
      );
    }

    const cleanPhone = phone.trim().replace(/\D/g, '').slice(-12);
    if (cleanPhone.length < 10) {
      return NextResponse.json(
        { success: false, message: 'Please provide a valid 10-digit mobile number.' },
        { status: 400 }
      );
    }

    const limitedPhone = await enforce([{ key: `leads:phone:${accountKey(cleanPhone)}`, limit: 3, windowSeconds: 3600 }]);
    if (limitedPhone) return limitedPhone;

    const emailText = clean(email, 254).toLowerCase();
    const cleanEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailText) ? emailText : undefined;
    const cleanName = clean(name, 80) || 'Prospective Learner';
    const selectedDomain = clean(preferredDomain) || clean(interest) || clean(course);
    const cleanCollege = clean(collegeName, 160);
    const cleanEducation = clean(education, 80);
    const cleanBranch = clean(branch, 80);
    const cleanYear = clean(year, 20);
    const leadSource = ALLOWED_SOURCES.includes(source) ? source : 'counselling_page';
    const isAmbassador = leadSource === 'campus_ambassador';
    // Free-text answers from the form, kept on the lead's history so the team sees them.
    const formNote = clean(note, 1000);
    const historyNote = formNote
      ? {
          agentId: 'system',
          agentName: isAmbassador ? 'Ambassador application' : 'Website form',
          note: formNote,
          status: 'new',
          createdAt: new Date(),
        }
      : null;
    const thanks = isAmbassador
      ? 'Thanks for applying! Our team will review your application and call you within 3 working days.'
      : null;

    // Find if lead with this phone already exists
    const last10 = cleanPhone.slice(-10);
    // last10 is digits only, so this pattern can't be abused.
    const existing = await Lead.findOne({ phone: { $regex: new RegExp(last10 + '$') } });

    if (existing) {
      if (cleanEmail && !existing.email) existing.email = cleanEmail;
      if (cleanName && (!existing.name || existing.name === 'Prospective Learner' || existing.name === 'Not Provided')) {
        existing.name = cleanName;
      }
      // Only fill in blanks: an anonymous form must not overwrite what's already on record.
      const lead: any = existing;
      if (selectedDomain && !lead.course) {
        lead.course = selectedDomain;
        lead.preferredDomain = selectedDomain;
      }
      if (cleanCollege && !lead.collegeName) lead.collegeName = cleanCollege;
      if (cleanEducation && !lead.education) lead.education = cleanEducation;
      if (cleanBranch && !lead.branch) lead.branch = cleanBranch;
      if (cleanYear && !lead.year) lead.year = cleanYear;

      if (historyNote) lead.callNotes = [...(lead.callNotes || []), historyNote];

      await existing.save();

      return NextResponse.json({
        success: true,
        message: thanks || 'Thank you! Your counselling request has been recorded. Our senior counsellor will call you shortly.',
      });
    }

    // Create new lead
    await Lead.create({
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      course: selectedDomain,
      preferredDomain: selectedDomain,
      collegeName: cleanCollege,
      education: cleanEducation,
      branch: cleanBranch,
      year: cleanYear,
      source: leadSource,
      status: 'new',
      statusUpdatedByName: isAmbassador ? 'Ambassador Page' : 'Counselling Page',
      statusUpdatedAt: new Date(),
      callNotes: historyNote ? [historyNote] : [],
    });

    return NextResponse.json({
      success: true,
      message:
        thanks ||
        'Thank you! Your career counselling request has been booked successfully. Our mentor will reach out within 24 hours.',
    });
  } catch (err: any) {
    console.error('[Public Lead Capture Error]:', err);
    return NextResponse.json(
      { success: false, message: 'Submission failed. Please try again.' },
      { status: 500 }
    );
  }
}
