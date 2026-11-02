import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/db';
import { checkOtp } from '../../../../../lib/otp';

export async function POST(req: Request) {
  try {
    await connectDB();
    const body = await req.json();
    const { email, otp } = body;

    if (!email || !otp) {
      return NextResponse.json(
        { success: false, message: 'Email and OTP code are required' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    // Counts wrong guesses and rejects expired codes; the code stays valid for the reset step.
    const check = await checkOtp(normalizedEmail, 'FORGOT_PASSWORD', otp);
    if (!check.ok) {
      return NextResponse.json({ success: false, message: check.message }, { status: check.status });
    }

    return NextResponse.json({
      success: true,
      message: 'OTP verified successfully. You can now reset your password.',
    });
  } catch (error: any) {
    console.error('[API Verify OTP Error]:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to verify OTP' },
      { status: 500 }
    );
  }
}
