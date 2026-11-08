import { NextResponse } from 'next/server';
import { waitUntil } from '@vercel/functions';
import { connectDB } from '../../../../../lib/db';
import { Otp } from '../../../../../lib/models';
import { sendOtpEmail } from '../../../../../lib/serverMailer';
import { generateOtp, otpCooldownSeconds } from '../../../../../lib/otp';
import { findAccountEmail } from '../../../../../lib/accountLookup';
import { enforce, clientIp, accountKey } from '../../../../../lib/rateLimit';

// Always gives the same answer, whether or not an account exists, and never reveals the
// account's email. Otherwise anyone with a phone number could look up someone's email.
const GENERIC_REPLY = {
  success: true,
  message: 'If an account matches, we’ve sent a 6-digit code to its email. It may take a minute to arrive.',
};

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const identifier = typeof (body.identifier ?? body.email) === 'string' ? String(body.identifier ?? body.email).trim() : '';
    if (!identifier) {
      return NextResponse.json(
        { success: false, message: 'Enter your registered email or mobile number.' },
        { status: 400 }
      );
    }

    const limited = await enforce([
      { key: `forgot:ip:${clientIp(req)}`, limit: 5, windowSeconds: 600 },
      { key: `forgot:acct:${accountKey(identifier)}`, limit: 3, windowSeconds: 600 },
    ]);
    if (limited) return limited;

    await connectDB();
    const email = await findAccountEmail(identifier);
    if (!email) return NextResponse.json(GENERIC_REPLY);

    // One code per minute per account; a repeat request inside that minute is quietly ignored.
    if ((await otpCooldownSeconds(email, 'FORGOT_PASSWORD')) > 0) return NextResponse.json(GENERIC_REPLY);

    const otpCode = generateOtp();
    await Otp.findOneAndUpdate(
      { email, purpose: 'FORGOT_PASSWORD' },
      { email, otp: otpCode, attempts: 0, purpose: 'FORGOT_PASSWORD', expiresAt: new Date(Date.now() + 10 * 60 * 1000) },
      { upsert: true, new: true }
    );

    waitUntil(
      sendOtpEmail(email, otpCode, 'Password Reset').catch((err: any) => {
        console.error('[Forgot password OTP email]', err?.message || err);
      })
    );

    return NextResponse.json(GENERIC_REPLY);
  } catch (error) {
    console.error('[forgot-password/send-otp]', error);
    return NextResponse.json({ success: false, message: 'Something went wrong. Try again.' }, { status: 500 });
  }
}
