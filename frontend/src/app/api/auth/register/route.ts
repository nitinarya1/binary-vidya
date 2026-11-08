import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { waitUntil } from '@vercel/functions';
import { connectDB } from '../../../../lib/db';
import { User, Otp, PendingRegistration } from '../../../../lib/models';
import { sendOtpEmail } from '../../../../lib/serverMailer';
import { isSuperAdminEmail } from '../../../../lib/auth-helpers';
import { generateOtp, otpCooldownSeconds } from '../../../../lib/otp';
import { enforce, clientIp, accountKey } from '../../../../lib/rateLimit';

const maskEmail = (email: string) => {
  const [local, domain] = email.split('@');
  const masked = local.length > 2 ? `${local[0]}***${local[local.length - 1]}` : `${local[0]}***`;
  return `${masked}@${domain}`;
};

const formatPhoneNumber = (input: string): string => {
  let cleaned = input.replace(/[^0-9+]/g, '');
  if (!cleaned.startsWith('+')) {
    if (cleaned.length === 10) {
      cleaned = '+91' + cleaned;
    } else {
      cleaned = '+' + cleaned;
    }
  }
  return cleaned;
};

export async function POST(req: Request) {
  try {
    const limitedIp = await enforce([{ key: `register:ip:${clientIp(req)}`, limit: 10, windowSeconds: 3600 }]);
    if (limitedIp) return limitedIp;

    await connectDB();
    const body = await req.json().catch(() => ({}));
    const { name, email, password, phone } = body || {};

    if (
      typeof name !== 'string' || !name.trim() || name.length > 80 ||
      typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.length > 254 ||
      typeof password !== 'string' || (phone !== undefined && typeof phone !== 'string')
    ) {
      return NextResponse.json(
        { success: false, message: 'Please provide your name, a valid email and a password.' },
        { status: 400 }
      );
    }
    if (password.length < 8 || password.length > 128) {
      return NextResponse.json(
        { success: false, message: 'Use a password between 8 and 128 characters.' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();

    const limitedAcct = await enforce([{ key: `register:acct:${accountKey(normalizedEmail)}`, limit: 5, windowSeconds: 3600 }]);
    if (limitedAcct) return limitedAcct;

    // Admin accounts are never created through public sign-up: that would let anyone
    // who registers the address first become an admin without proving they own it.
    if (isSuperAdminEmail(normalizedEmail)) {
      return NextResponse.json(
        { success: false, message: 'This email can’t be registered here. Sign in instead.' },
        { status: 403 }
      );
    }
    const existingUser = await User.findOne({ email: normalizedEmail }).select('_id').lean();
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: 'An account with this email already exists' },
        { status: 400 }
      );
    }

    let formattedPhone: string | undefined;
    if (phone && phone.trim()) {
      formattedPhone = formatPhoneNumber(phone);
      const existingPhone = await User.findOne({ phone: formattedPhone }).select('_id').lean();
      if (existingPhone) {
        return NextResponse.json(
          { success: false, message: 'An account with this mobile number already exists' },
          { status: 400 }
        );
      }
    }

    // Nothing is created yet: the details wait until the person proves they own the email
    // by entering the code we send to it (see register/verify).
    await PendingRegistration.findOneAndUpdate(
      { email: normalizedEmail },
      {
        email: normalizedEmail,
        name: name.trim(),
        phone: formattedPhone,
        passwordHash: await bcrypt.hash(password, 10),
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
      { upsert: true, new: true }
    );

    // At most one code a minute; wrong guesses carry over while the code is still valid.
    if ((await otpCooldownSeconds(normalizedEmail, 'REGISTER')) === 0) {
      const previous: any = await Otp.findOne({ email: normalizedEmail, purpose: 'REGISTER' }).lean();
      const attempts = previous && new Date(previous.expiresAt).getTime() > Date.now() ? previous.attempts || 0 : 0;
      const otpCode = generateOtp();
      await Otp.findOneAndUpdate(
        { email: normalizedEmail, purpose: 'REGISTER' },
        { email: normalizedEmail, otp: otpCode, attempts, purpose: 'REGISTER', expiresAt: new Date(Date.now() + 15 * 60 * 1000) },
        { upsert: true, new: true }
      );
      waitUntil(
        sendOtpEmail(normalizedEmail, otpCode, 'Confirm your Binary Vidya account').catch((err: any) => {
          console.error('[Register OTP email]', err?.message || err);
        })
      );
    }

    return NextResponse.json({
      success: true,
      requireOtp: true,
      email: normalizedEmail,
      maskedEmail: maskEmail(normalizedEmail),
      message: `We sent a 6-digit code to ${maskEmail(normalizedEmail)}. Enter it to finish creating your account.`,
    });
  } catch (error: any) {
    console.error('[API Register Error]:', error);
    return NextResponse.json(
      { success: false, message: 'We couldn’t create your account. Try again.' },
      { status: 500 }
    );
  }
}
