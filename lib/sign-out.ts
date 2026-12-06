'use client';

import { signOut } from 'next-auth/react';

/**
 * Signs the user out and clears anything the browser is holding on their behalf.
 *
 * `signOut` only drops the session cookie. On a shared device the service worker
 * cache and any Next.js router cache entries would otherwise outlive it, so they
 * are purged first — best-effort, never blocking the redirect.
 */
export async function signOutAndClearCaches(callbackUrl = '/login'): Promise<void> {
  try {
    if (typeof caches !== 'undefined') {
      const names = await caches.keys();
      await Promise.all(names.map((name) => caches.delete(name)));
    }

    navigator.serviceWorker?.controller?.postMessage({ type: 'CLEAR_CACHE' });
  } catch {
    // A failed cache purge must not trap the user in a signed-in session.
  }

  await signOut({ callbackUrl });
}
