import { NextResponse } from 'next/server';
import { connectDB } from './db';
import { RateLimit } from './models';

/**
 * The visitor's IP. The site sits behind Cloudflare, which sets cf-connecting-ip;
 * on Vercel alone x-real-ip / x-forwarded-for are set by the platform.
 */
export function clientIp(req: Request): string {
  const h = req.headers;
  return (
    h.get('cf-connecting-ip') ||
    h.get('x-real-ip') ||
    (h.get('x-forwarded-for') || '').split(',')[0].trim() ||
    'unknown'
  );
}

/**
 * Fixed-window counter: allows `limit` hits per `windowSeconds` for a key.
 * One atomic upsert per call. If the database is unreachable the request is
 * allowed, because the route itself will fail on its own DB call anyway.
 */
export async function hit(key: string, limit: number, windowSeconds: number): Promise<{ ok: boolean; retryAfter: number }> {
  const windowMs = windowSeconds * 1000;
  const bucket = Math.floor(Date.now() / windowMs);
  const resetAt = (bucket + 1) * windowMs;
  try {
    await connectDB();
    const doc: any = await RateLimit.findOneAndUpdate(
      { key: `${key}:${bucket}` },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(resetAt) } },
      { upsert: true, new: true }
    ).lean();
    const retryAfter = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
    return { ok: (doc?.count || 0) <= limit, retryAfter };
  } catch (err) {
    console.error('[rateLimit]', err);
    return { ok: true, retryAfter: 0 };
  }
}

export interface LimitRule {
  /** What is being limited, e.g. "login:ip:1.2.3.4". */
  key: string;
  limit: number;
  windowSeconds: number;
}

/**
 * Checks each rule; returns a 429 response for the first one exceeded, or null when
 * the request may go ahead. Usage:
 *   const limited = await enforce([{ key: `login:ip:${ip}`, limit: 20, windowSeconds: 600 }]);
 *   if (limited) return limited;
 */
export async function enforce(rules: LimitRule[]): Promise<NextResponse | null> {
  for (const r of rules) {
    const res = await hit(r.key, r.limit, r.windowSeconds);
    if (!res.ok) {
      const minutes = Math.ceil(res.retryAfter / 60);
      return NextResponse.json(
        {
          success: false,
          message: `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
        },
        { status: 429, headers: { 'Retry-After': String(res.retryAfter) } }
      );
    }
  }
  return null;
}

/** Lower-cased, trimmed identifier for per-account limits (email or phone digits). */
export function accountKey(identifier: unknown): string {
  const s = String(identifier ?? '').trim().toLowerCase();
  if (s.includes('@')) return s.slice(0, 254);
  return s.replace(/\D/g, '').slice(-10);
}
