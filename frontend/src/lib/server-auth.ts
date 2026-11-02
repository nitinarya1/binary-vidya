import jwt from 'jsonwebtoken';
import { connectDB } from './db';
import { User } from './models';
import { isSuperAdminEmail } from './auth-helpers';

/**
 * Verify the Bearer token (signature checked, never just decoded) and load the user.
 * Returns null when the request is not authenticated.
 */
export async function getAuthUser(req: Request): Promise<any | null> {
  const header = req.headers.get('authorization');
  if (!header || !header.startsWith('Bearer ')) return null;
  const secret = process.env.JWT_SECRET;
  if (!secret) return null; // fail closed
  try {
    const decoded: any = jwt.verify(header.split(' ')[1], secret);
    if (!decoded?.id) return null;
    await connectDB();
    const user: any = await User.findById(decoded.id).lean();
    return user || null;
  } catch {
    return null;
  }
}

export function isAdminUser(user: any): boolean {
  return Boolean(user && (user.role === 'admin' || isSuperAdminEmail(user.email)));
}

export function isStaffUser(user: any): boolean {
  return isAdminUser(user) || user?.role === 'instructor';
}

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
