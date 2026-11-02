import rateLimit from 'express-rate-limit';
import { Request } from 'express';

const json = (message: string) => ({ success: false, message });

/** Login / register / generic auth endpoints */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: json('Too many attempts. Please try again later.'),
});

/** OTP send/verify: keyed by IP + target email so one email can't be brute-forced */
export const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 6,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) =>
    `${req.ip}:${String((req.body && (req.body.email || req.body.identifier)) || '').toLowerCase()}`,
  message: json('Too many OTP attempts. Please wait 10 minutes and try again.'),
});

/** Public lead capture */
export const publicLeadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: json('Too many submissions. Please try again later.'),
});
