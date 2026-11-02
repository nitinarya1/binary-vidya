import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

import { getJwtSecret } from '../config/env';
import { User } from '../models/User';

/**
 * CRM JWT middleware — reads from cookie or Bearer header
 */
export const crmProtect = async (req: Request, res: Response, next: NextFunction) => {
  try {
    let token: string | undefined;

    // Try HttpOnly cookie first
    if (req.cookies && req.cookies.crm_token) {
      token = req.cookies.crm_token;
    }

    // Fallback to Bearer header
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authenticated.' });
    }

    const payload = jwt.verify(token, getJwtSecret()) as any;
    // Only tokens issued by the CRM login carry these roles; a student's site token is rejected.
    if (!payload?.id || !['agent', 'super_admin'].includes(payload.role)) {
      return res.status(403).json({ success: false, message: 'CRM access denied.' });
    }
    // Re-check the account so suspended or deleted agents lose access immediately.
    const user: any = await User.findById(payload.id).select('teamStatus').lean();
    if (!user || user.teamStatus === 'suspended') {
      return res.status(403).json({ success: false, message: 'CRM access denied.' });
    }
    (req as any).crmUser = payload;
    return next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired session.' });
  }
};

/**
 * Require super_admin role
 */
export const requireSuperAdmin = (req: Request, res: Response, next: NextFunction) => {
  const user = (req as any).crmUser;
  if (!user || user.role !== 'super_admin') {
    return res.status(403).json({ success: false, message: 'Super Admin access required.' });
  }
  return next();
};
