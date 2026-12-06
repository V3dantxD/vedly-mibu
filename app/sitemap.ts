import { MetadataRoute } from 'next';

export const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://mibu-tracker.vercel.app';

/**
 * Only publicly reachable routes belong here.
 *
 * `/` and `/changelog` were previously listed, but neither is in
 * PUBLIC_PREFIXES in proxy.ts — the edge gate answers anonymous requests for
 * them with a 307 to /login. Two of the three advertised URLs were redirects,
 * which Search Console reports as "Page with redirect" and drops from the index.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${baseUrl}/login`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${baseUrl}/register`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
  ];
}
