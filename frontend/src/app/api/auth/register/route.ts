import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { connectDB } from '../../../../lib/db';
import { User } from '../../../../lib/models';
import { sendWelcomeEmail } from '../../../../lib/serverMailer';
import { isSuperAdminEmail } from '../../../../lib/auth-helpers';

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

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: formattedPhone || undefined,
      password: hashedPassword,
      authProvider: 'local',
      role: 'student',
      isVerified: false,
    });

    // Send welcome email in background (fire-and-forget)
    sendWelcomeEmail({
      id: user._id.toString(),
      name: user.name,
      email: user.email || normalizedEmail,
      role: user.role,
      phone: user.phone,
    }).catch((mailErr) => {
      console.error('[Background Send Welcome Email Error]:', mailErr);
    });

    const token = jwt.sign({ id: user._id.toString() }, JWT_SECRET, { expiresIn: '7d' });

    return NextResponse.json(
      {
        success: true,
        message: 'Account created successfully',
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
    console.error('[API Register Error]:', error);
    return NextResponse.json(
      { success: false, message: 'We couldn’t create your account. Try again.' },
      { status: 500 }
    );
  }
}
