import { NextResponse } from 'next/server';
import { waitUntil } from '@vercel/functions';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { connectDB } from '../../../../lib/db';
import { User, Otp } from '../../../../lib/models';
import { sendOtpEmail } from '../../../../lib/serverMailer';
import { isSuperAdminEmail, isDefaultAdminEmail, hasAdminPanelAccess } from '../../../../lib/auth-helpers';
import { generateOtp } from '../../../../lib/otp';
import { enforce, clientIp, accountKey } from '../../../../lib/rateLimit';

const JWT_SECRET = process.env.JWT_SECRET as string; // required, no fallback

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
    await connectDB();
    const body = await req.json();
    const { email, identifier, phone, password } = body;
    const loginId = (identifier || email || phone || '').toString().trim();

    const limited = await enforce([
      { key: `login:ip:${clientIp(req)}`, limit: 30, windowSeconds: 600 },
      { key: `login:acct:${accountKey(loginId)}`, limit: 10, windowSeconds: 600 },
    ]);
    if (limited) return limited;

    if (!loginId || !password) {
      return NextResponse.json(
        { success: false, message: 'Please provide email or mobile number, and password' },
        { status: 400 }
      );
    }

    let user;
    if (loginId.includes('@')) {
      // Email lookup — uses index directly
      user = await User.findOne({ email: loginId.toLowerCase() }).select('+password');
    } else {
      // Phone lookup — try formatted variants only (avoids slow $regex collection scan)
      const formattedPhone = formatPhoneNumber(loginId);
      user = await User.findOne({
        $or: [
          { phone: formattedPhone },
          { phone: loginId },
        ],
      }).select('+password');
    }

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'That email or mobile number and password don’t match.' },
        { status: 401 }
      );
    }

    if (!user.password) {
      return NextResponse.json(
        { success: false, message: 'This account uses Google Sign-In. Please sign in with Google.' },
        { status: 400 }
      );
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return NextResponse.json(
        { success: false, message: 'That email or mobile number and password don’t match.' },
        { status: 401 }
      );
    }

    // Static imports used — no dynamic import penalty
    const isSuperAdmin = isDefaultAdminEmail(user.email) || isSuperAdminEmail(user.email);
    const rawDoc: any = user;
    const isTeamMember = Boolean(
      rawDoc.isTeamMember ||
      rawDoc.role === 'admin' ||
      rawDoc.department ||
      rawDoc.permissions?.manageCourses ||
      rawDoc.permissions?.manageTraining ||
      rawDoc.permissions?.manageCareers ||
      rawDoc.permissions?.manageTeam ||
      rawDoc.permissions?.viewAnalytics
    );

    // Only save if role upgrade is actually needed (not on every admin login)
    // Only super admins and staff with admin-panel permissions are admins; sales agents
    // (department only) stay as they are and use the CRM.
    if (hasAdminPanelAccess(user) && user.role !== 'admin') {
      user.role = 'admin';
      user.isTeamMember = true;
      await user.save();
    }

    if (user.teamStatus === 'suspended') {
      return NextResponse.json(
        { success: false, message: 'Your staff account has been suspended by the Super Administrator. Please contact management.' },
        { status: 403 }
      );
    }

    // Two-Factor Authentication (2FA) for All Users (Students, Staff, Admins)
    // Whether the student entered email or mobile number during login, OTP is always dispatched to their registered email!
    const normalizedEmail = (user.email || '').toLowerCase().trim();
    if (!normalizedEmail) {
      return NextResponse.json(
        { success: false, message: 'No registered email found for this account. Please contact support.' },
        { status: 400 }
      );
    }

    const otpCode = generateOtp();
    const otpPurpose = isSuperAdmin ? 'SUPER_ADMIN_LOGIN' : isTeamMember ? 'ADMIN_LOGIN' : 'STUDENT_LOGIN';

    const emailSubject = isSuperAdmin
      ? 'Super Admin Login Verification Code'
      : isTeamMember
      ? 'Team Member Login Verification Code'
      : 'Binary Vidya Student Login Verification Code';

    // Wrong guesses carry over while the previous code is still valid, so signing in
    // again can't be used to reset the 5-attempt limit and keep guessing.
    const previousOtp: any = await Otp.findOne({ email: normalizedEmail, purpose: otpPurpose }).lean();
    const carriedAttempts =
      previousOtp && new Date(previousOtp.expiresAt).getTime() > Date.now() ? previousOtp.attempts || 0 : 0;

    await Otp.findOneAndUpdate(
      { email: normalizedEmail, purpose: otpPurpose },
      {
        email: normalizedEmail,
        otp: otpCode,
        attempts: carriedAttempts,
        purpose: otpPurpose,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
      { upsert: true, new: true }
    );

    // 2. Extend serverless lifecycle so email sends in background without stalling HTTP response (<100ms total)
    waitUntil(
      sendOtpEmail(normalizedEmail, otpCode, emailSubject).catch((err: any) => {
        console.error('[Send Login OTP Background Error]:', err?.message || err);
      })
    );

    const emailParts = normalizedEmail.split('@');
    const localPart = emailParts[0];
    const maskedEmail = localPart.length > 2
      ? `${localPart[0]}***${localPart[localPart.length - 1]}@${emailParts[1]}`
      : `${localPart[0]}***@${emailParts[1]}`;

    return NextResponse.json({
      success: true,
      requireOtp: true,
      email: normalizedEmail,
      maskedEmail: maskedEmail,
      isSuperAdmin: isSuperAdmin,
      isTeamMember: isTeamMember,
      message: isSuperAdmin
        ? `Super Admin Verification: A 6-digit OTP has been sent to ${normalizedEmail}!`
        : `A 6-digit verification code has been sent to your registered email (${maskedEmail})!`,
    });
  } catch (error: any) {
    console.error('[API Login Error]:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Server error during login' },
      { status: 500 }
    );
  }
}
