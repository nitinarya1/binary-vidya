import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const rawHost = request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
  const hostname = rawHost.toLowerCase().split(':')[0]; // strip port if present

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

    // If path is already prefixed with /sales, allow it directly
    if (url.pathname.startsWith('/sales')) {
      return NextResponse.next();
    }

    // Rewrite clean subdomain paths to the internal /sales route group
    // e.g. https://sales.binaryvidya.com/           -> /sales
    // e.g. https://sales.binaryvidya.com/login      -> /sales/login
    // e.g. https://sales.binaryvidya.com/leads      -> /sales/leads
    // e.g. https://sales.binaryvidya.com/generate   -> /sales/generate
    // e.g. https://sales.binaryvidya.com/domains    -> /sales/domains
    // e.g. https://sales.binaryvidya.com/team       -> /sales/team
    // e.g. https://sales.binaryvidya.com/leaderboard-> /sales/leaderboard
    url.pathname = `/sales${url.pathname === '/' ? '' : url.pathname}`;
    return NextResponse.rewrite(url);
  }

  // =========================================================================
  // 2. If user accesses https://binaryvidya.com/sales on the main domain:
  //    Redirect them permanently (308) to https://sales.binaryvidya.com
  // =========================================================================
  if (url.pathname === '/sales' || url.pathname.startsWith('/sales/')) {
    const isLocalhost = hostname.includes('localhost') || hostname.includes('127.0.0.1');
    if (!isLocalhost && !isSalesSubdomain) {
      const targetSubPath = url.pathname.replace(/^\/sales/, '') || '/';
      const redirectUrl = new URL(targetSubPath, 'https://sales.binaryvidya.com');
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
