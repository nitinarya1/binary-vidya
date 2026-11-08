import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

const JWT_SECRET = process.env.JWT_SECRET as string; // required, no fallback

function forwardCookie(req: Request) {
  return req.headers.get('cookie') || '';
}

function getCookieValue(cookieHeader: string, name: string): string | null {
  const match = cookieHeader.match(new RegExp(`(^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[2]) : null;
}

export async function GET(req: Request) {
  const cookieStr = forwardCookie(req);
  const token = getCookieValue(cookieStr, 'crm_token');

  if (!token) {
    return NextResponse.json({ success: false, user: null }, { status: 200 });
  }

  try {
    const jwt = (await import('jsonwebtoken')).default;
    const decoded: any = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    if (decoded && decoded.id) {
      return NextResponse.json({
        success: true,
        user: decoded,
      });
    }
  } catch {}

  return NextResponse.json({ success: false, user: null }, { status: 200 });
}

export async function POST(req: Request) {
  const response = NextResponse.json({ success: true, message: 'Logged out.' });
  response.cookies.delete('crm_token');
  if (process.env.NODE_ENV === 'production') {
    response.cookies.set('crm_token', '', { maxAge: 0, path: '/', domain: '.binaryvidya.com' });
  }

  // Also call backend logout
  try {
    await fetch(`${BACKEND}/api/crm/auth/logout`, {
      method: 'POST',
      headers: { Cookie: forwardCookie(req) },
      credentials: 'include',
    });
  } catch {}

  return response;
}
