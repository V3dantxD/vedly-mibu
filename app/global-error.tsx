'use client';

import { useEffect } from 'react';

/**
 * Replaces the root layout entirely when the layout itself fails, so it cannot
 * rely on anything that layout provides: no --font-sans variable, no theme
 * class on <html>, and no guarantee the token stylesheet applied. Everything
 * here is deliberately literal and inline rather than token- or utility-based.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // Next.js masks production errors behind a digest. Logging it here is the
  // only way to correlate a user's report with the server-side stack trace.
  useEffect(() => {
    console.error('[global-error]', error.digest ?? '(no digest)', error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          minHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          padding: '1.5rem',
          textAlign: 'center',
          background: '#FBFBFF',
          color: '#16151F',
          fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            width: 64,
            height: 64,
            borderRadius: '9999px',
            background: '#FDECEC',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Inline SVG rather than an emoji: 💥 was announced as "collision"
              by screen readers and renders inconsistently across platforms. */}
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#B4231C"
               strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em', margin: 0 }}>
          A critical error occurred
        </h1>
        <p style={{ fontSize: '0.875rem', color: '#5C5870', maxWidth: '20rem', margin: 0 }}>
          The application encountered a fatal error.
        </p>
        {error.digest && (
          <p style={{ fontSize: '0.75rem', color: '#8A86A0', fontFamily: 'ui-monospace, monospace', margin: 0 }}>
            Reference: {error.digest}
          </p>
        )}
        <button
          onClick={() => reset()}
          style={{
            minHeight: '2.75rem',
            padding: '0 1.5rem',
            borderRadius: '0.75rem',
            border: 'none',
            background: '#16151F',
            color: '#FBFBFF',
            fontSize: '0.875rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Reset application
        </button>
      </body>
    </html>
  );
}
