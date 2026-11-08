import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { connectDB } from '../../../../../lib/db';
import { User, Otp } from '../../../../../lib/models';
import { isSuperAdminEmail, isDefaultAdminEmail, hasAdminPanelAccess } from '../../../../../lib/auth-helpers';
import { checkOtp } from '../../../../../lib/otp';
import { enforce, clientIp, accountKey } from '../../../../../lib/rateLimit';

const JWT_SECRET = process.env.JWT_SECRET as string; // required, no fallback

export async function POST(req: Request) {
  try {
    const limited = await enforce([{ key: `login-otp:ip:${clientIp(req)}`, limit: 30, windowSeconds: 600 }]);
    if (limited) return limited;
    await connectDB();
    const body = await req.json();
    const { email, otp } = body;

    if (!email || !otp) {
      return NextResponse.json(
        { success: false, message: 'Email and verification code are required' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user: any = await User.findOne({ email: normalizedEmail }).lean();

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Account record not found' },
        { status: 404 }
      );
    }

    const isSuper = isSuperAdminEmail(normalizedEmail);
    const isDefaultAdmin = isDefaultAdminEmail(normalizedEmail);
    // Admin = super admin or staff with an admin-panel permission (sales agents use the CRM instead).
    const isAdminUser = hasAdminPanelAccess(user);

    if (user.teamStatus === 'suspended') {
      return NextResponse.json(
        { success: false, message: 'Your account has been suspended by the Super Administrator. Please contact management.' },
        { status: 403 }
      );
    }

    // Counts wrong guesses (max 5) and rejects expired codes.
    const check = await checkOtp(normalizedEmail, ['ADMIN_LOGIN', 'SUPER_ADMIN_LOGIN', 'STUDENT_LOGIN'], otp);
    if (!check.ok) {
      return NextResponse.json({ success: false, message: check.message }, { status: check.status });
    }
    // Code is valid: consume it so it can't be reused.
    Otp.deleteOne({ _id: check.record._id }).exec().catch(() => {});

    // Only update role if genuinely needed (fire-and-forget)
    if (user.role !== 'admin' && isAdminUser) {
      User.findByIdAndUpdate(user._id, { role: 'admin', isTeamMember: true }).exec().catch(() => {});
    }

    const token = jwt.sign({ id: user._id.toString() }, JWT_SECRET, { expiresIn: '7d' });
    const mustChangePassword = Boolean(user.mustChangePassword);

    return NextResponse.json({
      success: true,
      message: isSuper
        ? 'Super Admin 2FA verified successfully! Redirecting to Super Admin Console...'
        : isAdminUser
        ? mustChangePassword
          ? 'Verification successful! Please choose a new permanent password.'
          : 'Admin 2FA verified successfully! Redirecting to Admin Console...'
        : 'Verification successful! Logging you in...',
      token,
      isSuperAdmin: isSuper,
      isAdmin: isAdminUser,
      mustChangePassword,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: isAdminUser ? 'admin' : (user.role || 'student'),
        avatar: user.avatar,
        isTeamMember: user.isTeamMember || false,
        department: user.department || '',
        permissions: user.permissions || {},
        teamStatus: user.teamStatus || 'active',
        mustChangePassword,
      },
    });
  } catch (error: any) {
    console.error('[API Super Admin Verify OTP Error]:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Verification failed' },
      { status: 500 }
    );
  }
}
