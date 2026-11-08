import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const rawHost = request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
  const hostname = rawHost.toLowerCase().split(':')[0]; // strip port if present

  // =========================================================================
  // 0. Remove from Vercel: permanently redirect any *.vercel.app traffic to https://binaryvidya.com
  // =========================================================================
  // www serves the same pages, so send it to the one address Google should index.
  if (hostname.endsWith('.vercel.app') || hostname === 'www.binaryvidya.com') {
    const redirectUrl = new URL(url.pathname, 'https://binaryvidya.com');
    redirectUrl.search = url.search;
    return NextResponse.redirect(redirectUrl, { status: 308 });
  }

  const isSalesSubdomain =
    hostname === 'sales.binaryvidya.com' ||
    hostname.startsWith('sales.');

  // =========================================================================
  // 1. If incoming request is for the `sales.` subdomain:
  // =========================================================================
  if (isSalesSubdomain) {
    // Pass Next.js internal routes and public assets directly
    if (
      url.pathname.startsWith('/_next') ||
      url.pathname.startsWith('/api') ||
      url.pathname.startsWith('/images') ||
      url.pathname.includes('.')
    ) {
      return NextResponse.next();
    }

    // If accessing root "/" on sales subdomain, redirect to /sales (or /sales/login if unauthenticated)
    if (url.pathname === '/') {
      const redirectUrl = new URL('/sales', request.url);
      return NextResponse.redirect(redirectUrl, { status: 307 });
    }

    // If accessing clean paths without /sales prefix like /login, /leads, etc., redirect to /sales/login, /sales/leads
    if (!url.pathname.startsWith('/sales')) {
      const redirectUrl = new URL(`/sales${url.pathname}`, request.url);
      redirectUrl.search = url.search;
      return NextResponse.redirect(redirectUrl, { status: 307 });
    }

    return NextResponse.next();
  }

  // =========================================================================
  // 2. If user accesses https://binaryvidya.com/sales on the main domain:
  //    Redirect them permanently (308) to https://sales.binaryvidya.com/sales
  // =========================================================================
  if (url.pathname === '/sales' || url.pathname.startsWith('/sales/')) {
    const isLocalhost = hostname.includes('localhost') || hostname.includes('127.0.0.1');
    if (!isLocalhost && !isSalesSubdomain) {
      const redirectUrl = new URL(url.pathname, 'https://sales.binaryvidya.com');
      redirectUrl.search = url.search;
      return NextResponse.redirect(redirectUrl, { status: 308 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt
     */
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
};
