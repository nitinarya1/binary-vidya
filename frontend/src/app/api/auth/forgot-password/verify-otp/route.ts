import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/db';
import { checkOtp } from '../../../../../lib/otp';
import { findAccountEmail } from '../../../../../lib/accountLookup';
import { enforce, clientIp } from '../../../../../lib/rateLimit';

// POST { identifier, otp } — identifier is what the person typed (email or mobile).
export async function POST(req: Request) {
  try {
    const limited = await enforce([{ key: `forgot-verify:ip:${clientIp(req)}`, limit: 20, windowSeconds: 600 }]);
    if (limited) return limited;

    const body = await req.json().catch(() => ({}));
    const identifier = body.identifier ?? body.email;
    if (!identifier || !body.otp) {
      return NextResponse.json({ success: false, message: 'Enter the 6-digit code.' }, { status: 400 });
    }

    await connectDB();
    const email = await findAccountEmail(identifier);
    if (!email) {
      return NextResponse.json({ success: false, message: 'Invalid or expired verification code.' }, { status: 400 });
    }

    // Counts wrong guesses and rejects expired codes; the code stays valid for the reset step.
    const check = await checkOtp(email, 'FORGOT_PASSWORD', body.otp);
    if (!check.ok) {
      return NextResponse.json({ success: false, message: check.message }, { status: check.status });
    }
    return NextResponse.json({ success: true, message: 'Code verified. Choose a new password.' });
  } catch (error) {
    console.error('[forgot-password/verify-otp]', error);
    return NextResponse.json({ success: false, message: 'Something went wrong. Try again.' }, { status: 500 });
  }
}
