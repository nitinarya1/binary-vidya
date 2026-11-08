import jwt from 'jsonwebtoken';
import { NextResponse } from 'next/server';
import { connectDB } from './db';
import { User } from './models';
import { isSuperAdminEmail } from './auth-helpers';

export interface CrmAuth {
  user: any;
  isSuperAdmin: boolean;
}

function readToken(req: Request): string | null {
  const header = req.headers.get('authorization');
  if (header?.startsWith('Bearer ')) return header.slice(7);
  const cookie = req.headers.get('cookie') || '';
  const match = cookie.match(/(?:^|;\s*)crm_token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

const deny = (status: number, message: string) => NextResponse.json({ success: false, message }, { status });

/**
 * Guard for every /api/crm/* handler (except crm/auth/*). Verifies the CRM token
 * (crm_token cookie or Bearer header) and re-loads the user, so suspended or removed
 * agents lose access immediately rather than when their 12h token expires.
 *
 * Usage:
 *   const auth = await requireCrmUser(req);            // any active CRM user
 *   const auth = await requireCrmUser(req, { superAdmin: true });
 *   if (auth instanceof NextResponse) return auth;
 */
export async function requireCrmUser(
  req: Request,
  opts: { superAdmin?: boolean } = {}
): Promise<CrmAuth | NextResponse> {
  const secret = process.env.JWT_SECRET;
  const token = readToken(req);
  if (!secret || !token) return deny(401, 'Please sign in to the CRM.');

  let decoded: any;
  try {
    decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
  } catch {
    return deny(401, 'Your CRM session has expired. Please sign in again.');
  }
  if (!decoded?.id) return deny(401, 'Please sign in to the CRM.');

  await connectDB();
  const user: any = await User.findById(decoded.id).lean();
  if (!user || user.teamStatus === 'suspended') return deny(403, 'CRM access denied.');

  const isSuperAdmin = isSuperAdminEmail(user.email) || Boolean(user.isSuperAdmin);
  const isAgent = isSuperAdmin || user.isTeamMember || Boolean(user.department) || Boolean(user.salesTeam);
  if (!isAgent) return deny(403, 'CRM access denied.');
  if (opts.superAdmin && !isSuperAdmin) return deny(403, 'Only a Super Admin can do this.');

  return { user, isSuperAdmin };
}
