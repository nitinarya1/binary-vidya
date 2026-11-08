import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { connectDB } from '../../../../../lib/db';
import { User, Otp, PendingRegistration } from '../../../../../lib/models';
import { sendWelcomeEmail } from '../../../../../lib/serverMailer';
import { checkOtp } from '../../../../../lib/otp';
import { enforce, clientIp } from '../../../../../lib/rateLimit';

const JWT_SECRET = process.env.JWT_SECRET as string; // required, no fallback

// POST { email, otp, password }
// Second step of sign-up: the code proves the person owns the email, so only now is the
// account created and a session issued.
export async function POST(req: Request) {
  try {
    const limited = await enforce([{ key: `register-verify:ip:${clientIp(req)}`, limit: 20, windowSeconds: 600 }]);
    if (limited) return limited;

    const body = await req.json().catch(() => ({}));
    const email = typeof body.email === 'string' ? body.email.toLowerCase().trim() : '';
    if (!email || !body.otp || typeof body.password !== 'string') {
      return NextResponse.json({ success: false, message: 'Enter the 6-digit code.' }, { status: 400 });
    }

    await connectDB();
    const check = await checkOtp(email, 'REGISTER', body.otp);
    if (!check.ok) {
      return NextResponse.json({ success: false, message: check.message }, { status: check.status });
    }

    const pending: any = await PendingRegistration.findOne({ email }).lean();
    // The password must match the one chosen in this sign-up, so a second sign-up for the
    // same email from someone else can't swap in their own password.
    if (!pending || !(await bcrypt.compare(body.password, pending.passwordHash))) {
      return NextResponse.json(
        { success: false, message: 'This sign-up has expired or changed. Please fill in the form again.' },
        { status: 400 }
      );
    }

    // Someone may have finished signing up with the same email or phone in the meantime.
    const clash = await User.findOne({
      $or: [{ email }, ...(pending.phone ? [{ phone: pending.phone }] : [])],
    })
      .select('_id')
      .lean();
    if (clash) {
      await Promise.all([PendingRegistration.deleteOne({ _id: pending._id }), Otp.deleteOne({ _id: check.record._id })]);
      return NextResponse.json(
        { success: false, message: 'An account with this email or mobile number already exists. Sign in instead.' },
        { status: 400 }
      );
    }

    const user = await User.create({
      name: pending.name,
      email,
      phone: pending.phone || undefined,
      password: pending.passwordHash,
      authProvider: 'local',
      role: 'student',
      isVerified: true,
    });

    await Promise.all([PendingRegistration.deleteOne({ _id: pending._id }), Otp.deleteOne({ _id: check.record._id })]);

    sendWelcomeEmail({
      id: user._id.toString(),
      name: user.name,
      email,
      role: user.role,
      phone: user.phone,
    }).catch((err) => console.error('[Welcome email]', err));

    const token = jwt.sign({ id: user._id.toString() }, JWT_SECRET, { expiresIn: '7d' });

    return NextResponse.json(
      {
        success: true,
        message: 'Account created.',
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          avatar: user.avatar,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('[register/verify]', error);
    const duplicate = error?.code === 11000;
    return NextResponse.json(
      {
        success: false,
        message: duplicate
          ? 'An account with this email or mobile number already exists. Sign in instead.'
          : 'We couldn’t create your account. Try again.',
      },
      { status: duplicate ? 400 : 500 }
    );
  }
}
