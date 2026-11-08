import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { connectDB } from '../../../../../lib/db';
import { User, Otp } from '../../../../../lib/models';
import { checkOtp } from '../../../../../lib/otp';
import { isSuperAdminEmail } from '../../../../../lib/auth-helpers';
import { enforce, clientIp, accountKey } from '../../../../../lib/rateLimit';

export const dynamic = 'force-dynamic';

const JWT_SECRET = process.env.JWT_SECRET as string; // required, no fallback

export async function POST(req: Request) {
  try {
    const limited = await enforce([{ key: `crm-otp:ip:${clientIp(req)}`, limit: 20, windowSeconds: 600 }]);
    if (limited) return limited;
    const body = await req.json();
    const { email, otp } = body || {};
    if (typeof email !== 'string' || typeof otp !== 'string' || !email || !otp) {
      return NextResponse.json(
        { success: false, message: 'Email and verification code are required.' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    await connectDB();

    // 1. Verify the code (wrong guesses counted, max 5; expired codes rejected), then consume it.
    const check = await checkOtp(normalizedEmail, ['CRM_AGENT_LOGIN', 'SUPER_ADMIN_LOGIN', 'ADMIN_LOGIN'], otp);
    if (!check.ok) {
      return NextResponse.json({ success: false, message: check.message }, { status: check.status });
    }
    await Otp.deleteOne({ _id: check.record._id });

    // 2. Fetch User and issue session (lean query)
    const user = await User.findOne({ email: normalizedEmail }).lean();
    if (!user) {
      return NextResponse.json({ success: false, message: 'User record not found.' }, { status: 404 });
    }

    if ((user as any).teamStatus === 'suspended') {
      return NextResponse.json(
        { success: false, message: 'Your account has been suspended. Contact your Super Administrator.' },
        { status: 403 }
      );
    }

    // Same rule as the CRM login route: the admin-panel role alone doesn't make a CRM super admin.
    const isSuperAdmin =
      Boolean((user as any).isSuperAdmin) ||
      user.email === 'aryar0779@gmail.com' ||
      user.email === 'binaryvidyaadmin@gmail.com' ||
      isSuperAdminEmail(user.email);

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

    const response = NextResponse.json({
      success: true,
      user: payload,
      mustChangePassword: Boolean((user as any).mustChangePassword),
      message: 'Logged in successfully.',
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
    console.error('[CRM Verify OTP Error]:', err);
    return NextResponse.json(
      { success: false, message: 'Verification failed. Please try again.' },
      { status: 500 }
    );
  }
}

