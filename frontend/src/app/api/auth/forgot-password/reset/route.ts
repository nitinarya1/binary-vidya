import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectDB } from '../../../../../lib/db';
import { User, Otp } from '../../../../../lib/models';
import { checkOtp } from '../../../../../lib/otp';
import { findAccountEmail } from '../../../../../lib/accountLookup';
import { enforce, clientIp } from '../../../../../lib/rateLimit';

// POST { identifier, otp, newPassword }
export async function POST(req: Request) {
  try {
    const limited = await enforce([{ key: `forgot-reset:ip:${clientIp(req)}`, limit: 20, windowSeconds: 600 }]);
    if (limited) return limited;

    const body = await req.json().catch(() => ({}));
    const identifier = body.identifier ?? body.email;
    const { otp, newPassword } = body;
    if (!identifier || !otp || typeof newPassword !== 'string') {
      return NextResponse.json({ success: false, message: 'Code and new password are required.' }, { status: 400 });
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      return NextResponse.json({ success: false, message: 'Use a password between 8 and 128 characters.' }, { status: 400 });
    }

    await connectDB();
    const email = await findAccountEmail(identifier);
    if (!email) {
      return NextResponse.json({ success: false, message: 'Invalid or expired verification code.' }, { status: 400 });
    }

    // Re-checks the code here (with expiry and attempt limits) so the reset can't skip verification.
    const check = await checkOtp(email, 'FORGOT_PASSWORD', otp);
    if (!check.ok) {
      return NextResponse.json({ success: false, message: check.message }, { status: check.status });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return NextResponse.json({ success: false, message: 'Invalid or expired verification code.' }, { status: 400 });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    await Otp.deleteMany({ email, purpose: 'FORGOT_PASSWORD' });

    return NextResponse.json({ success: true, message: 'Password updated. You can now sign in.' });
  } catch (error) {
    console.error('[forgot-password/reset]', error);
    return NextResponse.json({ success: false, message: 'Something went wrong. Try again.' }, { status: 500 });
  }
}
