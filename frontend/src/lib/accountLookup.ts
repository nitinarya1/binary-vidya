import { User } from './models';

const formatPhoneNumber = (input: string): string => {
  let cleaned = input.replace(/[^0-9+]/g, '');
  if (!cleaned.startsWith('+')) cleaned = cleaned.length === 10 ? '+91' + cleaned : '+' + cleaned;
  return cleaned;
};

/**
 * Finds the account for what a person typed: an email address or a mobile number in any
 * common format. Returns the account's email, or null. Exact-match lookups only.
 */
export async function findAccountEmail(identifier: unknown): Promise<string | null> {
  if (typeof identifier !== 'string') return null;
  const target = identifier.trim();
  if (!target || target.length > 254) return null;

  let user: any;
  if (target.includes('@')) {
    user = await User.findOne({ email: target.toLowerCase() }).select('email').lean();
  } else {
    const digits = target.replace(/\D/g, '');
    if (digits.length < 10) return null;
    const last10 = digits.slice(-10);
    user = await User.findOne({
      phone: { $in: [formatPhoneNumber(target), target, last10, `+91${last10}`, `91${last10}`] },
    })
      .select('email')
      .lean();
  }
  return user?.email ? String(user.email).toLowerCase().trim() : null;
}
