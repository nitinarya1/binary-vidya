import crypto from 'crypto';
import { Otp } from '../models/Otp';

export const OTP_LENGTH = 6;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000;

/** Cryptographically random 6-digit code. */
export function generateOtp(): string {
  return crypto.randomInt(10 ** (OTP_LENGTH - 1), 10 ** OTP_LENGTH).toString();
}

/**
 * Returns the seconds left before another code may be sent to this email for this
 * purpose, or 0 if sending is allowed. Stops OTP flooding and fast code cycling.
 */
export async function otpCooldownSeconds(email: string, purpose: string): Promise<number> {
  const last: any = await Otp.findOne({ email, purpose }).sort({ updatedAt: -1 }).select('updatedAt').lean();
  if (!last?.updatedAt) return 0;
  const left = RESEND_COOLDOWN_MS - (Date.now() - new Date(last.updatedAt).getTime());
  return left > 0 ? Math.ceil(left / 1000) : 0;
}

export type OtpCheck =
  | { ok: true; record: any }
  | { ok: false; status: number; message: string };

/**
 * Checks a submitted code against the latest OTP for this email + purpose.
 * The code is never used as a query filter, so every wrong guess is counted;
 * after MAX_ATTEMPTS wrong guesses the code is burned. Expired codes are rejected.
 * The record is NOT deleted on success: callers consume it when the flow finishes.
 */
export async function checkOtp(email: string, purpose: string | string[], code: unknown): Promise<OtpCheck> {
  const purposes = Array.isArray(purpose) ? purpose : [purpose];
  const record: any = await Otp.findOne({ email, purpose: { $in: purposes } }).sort({ updatedAt: -1 });
  if (!record) return { ok: false, status: 400, message: 'Invalid or expired verification code.' };

  if (new Date() > record.expiresAt) {
    await Otp.deleteOne({ _id: record._id });
    return { ok: false, status: 400, message: 'This code has expired. Please request a new one.' };
  }
  if ((record.attempts || 0) >= MAX_ATTEMPTS) {
    await Otp.deleteOne({ _id: record._id });
    return { ok: false, status: 429, message: 'Too many wrong attempts. Please request a new code.' };
  }

  const submitted = Buffer.from(String(code ?? '').trim());
  const expected = Buffer.from(String(record.otp));
  const match = submitted.length === expected.length && crypto.timingSafeEqual(submitted, expected);
  if (!match) {
    await Otp.updateOne({ _id: record._id }, { $inc: { attempts: 1 } });
    const left = MAX_ATTEMPTS - (record.attempts || 0) - 1;
    return {
      ok: false,
      status: 400,
      message: left > 0 ? `Incorrect code. ${left} attempt${left === 1 ? '' : 's'} left.` : 'Too many wrong attempts. Please request a new code.',
    };
  }
  return { ok: true, record };
}
