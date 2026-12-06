import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

/**
 * Edge auth gate. (In Next.js 16 this file replaces `middleware.ts`.)
 *
 * This only redirects unauthenticated *navigation*; it is not the authorization
 * boundary. Server Actions and route handlers are reachable directly and
 * enforce their own checks via `lib/dal.ts`.
 */

/** Path prefixes that must stay reachable without a session. */
const PUBLIC_PREFIXES = [
  '/login',
  '/register',
  '/api/auth',
  // Authenticates itself with CRON_SECRET (see app/api/cron/recurring/route.ts).
  // Without this entry the scheduled run was answered with a 307 to /login and
  // never actually executed.
  '/api/cron',
  '/logo.jpg',
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  const isPublicPath = PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (token && (pathname === '/login' || pathname === '/register')) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  if (!token && !isPublicPath) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Everything except Next.js internals, static assets, and the files
    // crawlers fetch anonymously. robots.txt and sitemap.xml previously matched
    // and were answered with a 307 to /login, making the site un-indexable
    // despite the SEO metadata added in 8b3d80f.
    '/((?!_next/static|_next/image|favicon.ico|manifest.json|sw.js|robots.txt|sitemap.xml|icons/).*)',
  ],
};
