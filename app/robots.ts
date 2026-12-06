import { MetadataRoute } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://mibu-tracker.vercel.app';

/**
 * Everything except /login and /register sits behind the auth gate in proxy.ts,
 * so crawling it only produces 307s. `allow: '/'` previously invited crawlers
 * into the whole authenticated app.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/login', '/register'],
      disallow: [
        '/api/',
        '/add',
        '/history',
        '/analytics',
        '/groups',
        '/profile',
        '/recurring',
        '/changelog',
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
