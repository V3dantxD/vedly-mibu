import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== 'production';

/**
 * Content Security Policy.
 *
 * `'unsafe-inline'` for scripts is unavoidable without threading a per-request
 * nonce through the root layout: the App Router inlines its hydration bootstrap
 * and flight payload as inline <script> tags. The policy still pins every
 * script/style/connect origin to this app, which is what stops an injected
 * `<script src="https://evil.tld/x.js">` from loading.
 *
 * `'unsafe-eval'` is development-only — Turbopack's HMR client needs it.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://lh3.googleusercontent.com",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? ' ws: wss:' : ''}`,
  // Google sign-in is a top-level redirect, not a frame or an XHR.
  "form-action 'self' https://accounts.google.com",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "manifest-src 'self'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  // Belt-and-braces for browsers that predate frame-ancestors.
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-DNS-Prefetch-Control', value: 'off' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
  // Two years, so the domain is eligible for the HSTS preload list.
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

const nextConfig: NextConfig = {
  // Don't advertise the framework version to scanners.
  poweredByHeader: false,

  // Fail the production build on type errors rather than shipping them.
  // (Next.js 16 dropped the `eslint` key along with `next lint` — linting is a
  // separate `npx eslint .` step now.)
  typescript: { ignoreBuildErrors: false },

  images: {
    formats: ['image/avif', 'image/webp'],
    // Matches the breakpoints this app actually uses (sm/md/lg/xl, plus 2x).
    deviceSizes: [384, 640, 768, 1024, 1280, 1536, 2048],
    imageSizes: [16, 32, 48, 64, 96, 128, 256],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        // Authenticated HTML must never be stored by a shared cache or replayed
        // from the bfcache after sign-out.
        source: '/((?!_next/static|_next/image|icons/|favicon.ico|manifest.json|robots.txt|sitemap.xml).*)',
        headers: [
          { key: 'Cache-Control', value: 'no-store, must-revalidate' },
        ],
      },
    ];
  },
};

export default nextConfig;
