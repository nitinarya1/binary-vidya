import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { connectDB } from '../../../lib/db';
import { Coupon, Lead } from '../../../lib/models';
import { enforce, clientIp, accountKey } from '../../../lib/rateLimit';
import {
  SKILL_TRACKS,
  OFFER_HOURS,
  OFFER_MAX_DISCOUNT,
  offerFor,
  publicQuestions,
  publicTracks,
} from '../../../lib/skillTest';

export const dynamic = 'force-dynamic';

const clean = (v: unknown, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// GET /api/skill-test            -> list of tracks
// GET /api/skill-test?track=xyz  -> that track's questions, without answers
export async function GET(req: Request) {
  const track = new URL(req.url).searchParams.get('track');
  if (!track) return NextResponse.json({ success: true, tracks: publicTracks() });
  const data = publicQuestions(track);
  if (!data) return NextResponse.json({ success: false, message: 'Unknown test track.' }, { status: 404 });
  return NextResponse.json({ success: true, test: data });
}

// Short, unambiguous code: no 0/O or 1/I.
function newCouponCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let out = '';
  for (let i = 0; i < 6; i++) out += alphabet[bytes[i] % alphabet.length];
  return `SKILL-${out}`;
}

// POST /api/skill-test  { track, answers: (number|null)[], name, phone, email }
// Scores on the server, saves the student as a CRM lead and issues a one-time coupon.
export async function POST(req: Request) {
  try {
    const ip = clientIp(req);
    const limitedIp = await enforce([{ key: `skilltest:ip:${ip}`, limit: 10, windowSeconds: 3600 }]);
    if (limitedIp) return limitedIp;

    const body = await req.json().catch(() => ({}));
    const track = SKILL_TRACKS.find((t) => t.id === body.track);
    if (!track) {
      return NextResponse.json({ success: false, message: 'Unknown test track.' }, { status: 400 });
    }

    const name = clean(body.name, 80);
    const emailText = clean(body.email, 254).toLowerCase();
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailText) ? emailText : '';
    const phone = clean(body.phone, 20).replace(/\D/g, '').slice(-10);
    if (!name) return NextResponse.json({ success: false, message: 'Enter your name.' }, { status: 400 });
    if (phone.length !== 10) {
      return NextResponse.json({ success: false, message: 'Enter a valid 10-digit mobile number.' }, { status: 400 });
    }
    if (!email) return NextResponse.json({ success: false, message: 'Enter a valid email address.' }, { status: 400 });

    const limitedPhone = await enforce([
      { key: `skilltest:phone:${accountKey(phone)}`, limit: 3, windowSeconds: 86400 },
    ]);
    if (limitedPhone) return limitedPhone;

    const answers: unknown[] = Array.isArray(body.answers) ? body.answers.slice(0, track.questions.length) : [];
    const results = track.questions.map((q, i) => {
      const a = answers[i];
      return typeof a === 'number' && a === q.answer;
    });
    const correct = results.filter(Boolean).length;
    const total = track.questions.length;
    const percent = Math.round((correct / total) * 100);
    const band = offerFor(percent);

    await connectDB();

    // Issue a single-use coupon, valid for OFFER_HOURS, on every program.
    const validUntil = new Date(Date.now() + OFFER_HOURS * 3600 * 1000);
    let code = newCouponCode();
    for (let tries = 0; tries < 3 && (await Coupon.exists({ code })); tries++) code = newCouponCode();
    await Coupon.create({
      code,
      discountType: 'percentage',
      discountValue: band.discount,
      maxDiscountAmount: OFFER_MAX_DISCOUNT,
      minOrderAmount: 0,
      applicableTo: 'all',
      isActive: true,
      validUntil,
      maxUsageLimit: 1,
      usageCount: 0,
      description: `Skill test reward for ${name}: ${band.discount}% off (${track.label}, scored ${percent}%).`,
    });

    // Save or update the CRM lead so the sales team can follow up while the offer is live.
    const note = {
      agentId: 'system',
      agentName: 'Skill test',
      note: `Took the ${track.label} skill test: ${correct}/${total} (${percent}%). Coupon ${code} for ${band.discount}% off, valid until ${validUntil.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}.`,
      status: 'new',
      createdAt: new Date(),
    };
    const existing: any = await Lead.findOne({ phone: { $regex: new RegExp(phone + '$') } });
    if (existing) {
      if (!existing.email) existing.email = email;
      if (!existing.name || existing.name === 'Prospective Learner') existing.name = name;
      if (!existing.course) {
        existing.course = track.label;
        existing.preferredDomain = track.label;
      }
      existing.temperature = 'hot';
      existing.callNotes = [...(existing.callNotes || []), note];
      await existing.save();
    } else {
      await Lead.create({
        name,
        phone,
        email,
        course: track.label,
        preferredDomain: track.label,
        source: 'skill_test',
        status: 'new',
        temperature: 'hot',
        statusUpdatedByName: 'Skill test',
        statusUpdatedAt: new Date(),
        callNotes: [note],
      });
    }

    return NextResponse.json({
      success: true,
      correct,
      total,
      percent,
      level: band.label,
      // Right/wrong per question only. The correct options are not revealed, so a retake isn't a free 30%.
      results,
      recommend: track.recommend,
      coupon: {
        code,
        discount: band.discount,
        maxDiscount: OFFER_MAX_DISCOUNT,
        validUntil: validUntil.toISOString(),
      },
    });
  } catch (err) {
    console.error('[Skill test submit error]:', err);
    return NextResponse.json({ success: false, message: "We couldn't score your test. Try again." }, { status: 500 });
  }
}
