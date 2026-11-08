import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { connectDB } from '../../../../lib/db';
import { User, Otp } from '../../../../lib/models';
import { sendOtpEmail, sendWelcomeEmail } from '../../../../lib/serverMailer';
import { isSuperAdminEmail } from '../../../../lib/auth-helpers';
import { generateOtp } from '../../../../lib/otp';
import { enforce, clientIp, accountKey } from '../../../../lib/rateLimit';

const JWT_SECRET = process.env.JWT_SECRET as string; // required, no fallback

const allowedClientIds = () =>
  [process.env.GOOGLE_CLIENT_ID, process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID, ...(process.env.GOOGLE_ALLOWED_CLIENT_IDS || '').split(',')]
    .map((id) => (id || '').trim())
    .filter(Boolean);

interface GoogleIdentity {
  email: string;
  name?: string;
  picture?: string;
  sub?: string;
}

// Checks the token with Google, then requires it to be issued for our client ID
// and to carry a verified email.
async function verifyGoogleIdentity(credential?: string, accessToken?: string): Promise<GoogleIdentity | null> {
  const clientIds = allowedClientIds();
  if (clientIds.length === 0) return null;
  try {
    if (credential) {
      const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
      if (!res.ok) return null;
      const info = await res.json();
      const verified = info.email_verified === true || info.email_verified === 'true';
      if (!clientIds.includes(info.aud) || !verified || !info.email) return null;
      return { email: info.email, name: info.name, picture: info.picture, sub: info.sub };
    }
    if (accessToken) {
      const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`);
      if (!res.ok) return null;
      const info = await res.json();
      const verified = info.email_verified === true || info.email_verified === 'true';
      if (!clientIds.includes(info.aud || info.azp) || !verified || !info.email) return null;
      const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const profile = profileRes.ok ? await profileRes.json() : {};
      if (profile.email && profile.email.toLowerCase() !== String(info.email).toLowerCase()) return null;
      return { email: info.email, name: profile.name, picture: profile.picture, sub: info.sub || profile.sub };
    }
  } catch (err) {
    console.warn('[Google Auth] token verification failed:', err);
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const limited = await enforce([{ key: `google:ip:${clientIp(req)}`, limit: 30, windowSeconds: 600 }]);
    if (limited) return limited;
    const body = await req.json();
    const { credential, accessToken } = body;

    // Identity comes only from a token Google has verified for OUR client ID.
    // Emails/names sent in the request body are never trusted.
    const identity = await verifyGoogleIdentity(credential, accessToken);
    if (!identity) {
      return NextResponse.json(
        { success: false, message: 'Google sign-in could not be verified. Please try again.' },
        { status: 401 }
      );
    }
    await connectDB();
    const userEmail = identity.email;
    const userName = identity.name;
    const userAvatar = identity.picture;
    const userGoogleId = identity.sub;

    if (!userEmail) {
      return NextResponse.json(
        { success: false, message: 'Google authentication failed to provide email' },
        { status: 400 }
      );
    }

    const normalizedEmail = userEmail.toLowerCase().trim();
    let user = await User.findOne({ email: normalizedEmail });

    const roleToSet = isSuperAdminEmail(normalizedEmail) ? 'admin' : 'student';

    if (!user) {
      user = await User.create({
        name: userName || normalizedEmail.split('@')[0],
        email: normalizedEmail,
        avatar: userAvatar || '',
        googleId: userGoogleId,
        authProvider: 'google',
        role: roleToSet,
        isVerified: true,
      });

      // Send welcome email in background (fire-and-forget)
      sendWelcomeEmail({
        id: user._id.toString(),
        name: user.name,
        email: user.email || normalizedEmail,
        role: user.role,
      }).catch((mailErr) => {
        console.error('[Background Send Google Welcome Email Error]:', mailErr);
      });
    } else {
      // Only save if something actually changed
      let needsSave = false;
      if (userName && user.name !== userName) { user.name = userName; needsSave = true; }
      if (!user.googleId && userGoogleId) { user.googleId = userGoogleId; needsSave = true; }
      if (userAvatar && user.avatar !== userAvatar) { user.avatar = userAvatar; needsSave = true; }
      if (isSuperAdminEmail(normalizedEmail) && user.role !== 'admin') {
        user.role = 'admin';
        needsSave = true;
      }
      if (needsSave) await user.save();
    }

    if (isSuperAdminEmail(normalizedEmail)) {
      const otpCode = generateOtp();
      const superAdminEmail = 'aryar0779@gmail.com';

      await Otp.findOneAndUpdate(
        { email: normalizedEmail, purpose: 'SUPER_ADMIN_LOGIN' },
        {
          email: normalizedEmail,
          otp: otpCode,
          attempts: 0,
          purpose: 'SUPER_ADMIN_LOGIN',
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
        { upsert: true, new: true }
      );

      // FIRE-AND-FORGET: respond instantly, email sends in background
      sendOtpEmail(superAdminEmail, otpCode, 'Super Admin Google Sign-In Verification').catch((err: any) => {
        console.error('[Send Google Super Admin Login OTP Error]:', err?.message || err);
      });

      const emailParts = normalizedEmail.split('@');
      const localPart = emailParts[0];
      const maskedEmail = `${localPart[0]}***${localPart[localPart.length - 1]}@${emailParts[1]}`;

      return NextResponse.json({
        success: true,
        requireOtp: true,
        email: normalizedEmail,
        maskedEmail: maskedEmail || 'a***9@gmail.com',
        isSuperAdmin: true,
        message: `Super Admin Verification: A 6-digit OTP has been sent to ${superAdminEmail}!`,
      });
    }

    const token = jwt.sign({ id: user._id.toString() }, JWT_SECRET, { expiresIn: '7d' });

    return NextResponse.json({
      success: true,
      message: 'Google sign-in successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
      },
    });
  } catch (error: any) {
    console.error('[API Google Login Error]:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Google sign-in failed' },
      { status: 500 }
    );
  }
}
