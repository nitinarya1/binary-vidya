import { NextResponse } from 'next/server';
import { waitUntil } from '@vercel/functions';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { connectDB } from '../../../../../lib/db';
import { User, Otp } from '../../../../../lib/models';
import { sendOtpEmail } from '../../../../../lib/serverMailer';
import { isSuperAdminEmail, hasAdminPanelAccess } from '../../../../../lib/auth-helpers';
import { generateOtp } from '../../../../../lib/otp';
import { enforce, clientIp, accountKey } from '../../../../../lib/rateLimit';

export const dynamic = 'force-dynamic';

const JWT_SECRET = process.env.JWT_SECRET as string; // required, no fallback

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'Please enter both your work email and password.' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();

    const limited = await enforce([
      { key: `crm-login:ip:${clientIp(req)}`, limit: 30, windowSeconds: 600 },
      { key: `crm-login:acct:${accountKey(normalizedEmail)}`, limit: 10, windowSeconds: 600 },
    ]);
    if (limited) return limited;

    await connectDB();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'That email and password don’t match.' },
        { status: 401 }
      );
    }

    if (!user.password) {
      return NextResponse.json(
        { success: false, message: 'Password is not set for this account. Please use Forgot Password.' },
        { status: 400 }
      );
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return NextResponse.json(
        { success: false, message: 'That email and password don’t match.' },
        { status: 401 }
      );
    }

    if (user.teamStatus === 'suspended') {
      return NextResponse.json(
        { success: false, message: 'Your sales account has been suspended by management. Please contact your Super Administrator.' },
        { status: 403 }
      );
    }

    const isSuperAdmin =
      user.email === 'aryar0779@gmail.com' ||
      user.email === 'binaryvidyaadmin@gmail.com' ||
      isSuperAdminEmail(user.email) ||
      Boolean((user as any).isSuperAdmin);

    const isAuthorizedAgent =
      isSuperAdmin ||
      user.isTeamMember ||
      Boolean(user.department) ||
      Boolean((user as any).salesTeam);

    if (!isAuthorizedAgent) {
      return NextResponse.json(
        { success: false, message: 'Access denied. You are not registered as an authorized CRM agent.' },
        { status: 403 }
      );
    }

    // 1. Emailed 6-digit code for super admins and anyone with admin-panel access.
    // A CRM session token is also accepted by the admin APIs, so it must not be weaker
    // than the main site's sign-in.
    if (isSuperAdmin || hasAdminPanelAccess(user)) {
      const otpCode = generateOtp();
      const otpPurpose = isSuperAdmin ? 'SUPER_ADMIN_LOGIN' : 'ADMIN_LOGIN';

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

      waitUntil(
        sendOtpEmail(normalizedEmail, otpCode, 'Binary Vidya CRM Login Verification Code').catch((err: any) => {
          console.error('[CRM Login OTP Error]:', err?.message || err);
        })
      );

      const emailParts = normalizedEmail.split('@');
      const localPart = emailParts[0];
      const maskedEmail = `${localPart[0]}***${localPart[localPart.length - 1]}@${emailParts[1]}`;

      return NextResponse.json({
        success: true,
        requireOtp: true,
        email: normalizedEmail,
        maskedEmail,
        isSuperAdmin,
        message: `We sent a 6-digit code to ${maskedEmail}.`,
      });
    }

    // ──────────────────────────────────────────────────────────────────────────
    // 2. Sales agents without admin access: password only
    // ──────────────────────────────────────────────────────────────────────────
    const teamName =
      user.department && ['CSM', 'BDA', 'Lead Generation'].includes(user.department)
        ? user.department
        : (user as any).salesTeam && ['CSM', 'BDA', 'Lead Generation'].includes((user as any).salesTeam)
        ? (user as any).salesTeam
        : user.department && user.department !== 'sales'
        ? user.department
        : 'BDA';

    const payload = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: isSuperAdmin ? 'super_admin' : 'agent',
      department: teamName,
      salesTeam: teamName,
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '12h' });
    const mustChangePassword = Boolean(user.mustChangePassword);

    const response = NextResponse.json({
      success: true,
      user: payload,
      token,
      mustChangePassword,
      message: mustChangePassword
        ? 'Login successful. Please create your permanent password.'
        : 'Logged in successfully.',
    });

    response.cookies.set('crm_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 12 * 60 * 60,
      path: '/',
      domain: process.env.NODE_ENV === 'production' ? '.binaryvidya.com' : undefined,
    });

    return response;
  } catch (err: any) {
    console.error('[CRM Auth Login Route Error]:', err);
    return NextResponse.json(
      { success: false, message: err.message || 'Server error during login' },
      { status: 500 }
    );
  }
}
