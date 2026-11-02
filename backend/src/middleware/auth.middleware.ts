import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User, IUser } from '../models/User';
import { getJwtSecret } from '../config/env';

export interface AuthenticatedRequest extends Request {
  user?: IUser;
}

const SUPER_ADMIN_EMAIL = 'aryar0779@gmail.com';

/** Verify the Bearer token and load the user. Returns null if invalid. */
export const getAuthUser = async (req: Request): Promise<IUser | null> => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  try {
    const decoded = jwt.verify(header.split(' ')[1], getJwtSecret()) as { id: string };
    const user = await User.findById(decoded.id).select('-password');
    return user || null;
  } catch {
    return null;
  }
};

export const protect = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const user = await getAuthUser(req);
  if (!user) {
    res.status(401).json({ success: false, message: 'Not authorized. Please sign in.' });
    return;
  }
  req.user = user;
  next();
};

const isAdminUser = (u: any): boolean =>
  Boolean(u && (u.role === 'admin' || u.isSuperAdmin || u.email === SUPER_ADMIN_EMAIL));

/** Use AFTER protect */
export const requireAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  if (isAdminUser(req.user)) return next();
  res.status(403).json({ success: false, message: 'Admin access required' });
};

/** Admin or instructor (live classes, uploads). Use AFTER protect */
export const requireStaff = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  if (isAdminUser(req.user) || (req.user as any)?.role === 'instructor') return next();
  res.status(403).json({ success: false, message: 'Instructor or admin access required' });
};
