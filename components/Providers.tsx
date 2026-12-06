'use client';

import { SessionProvider } from 'next-auth/react';
import { MotionConfig } from 'framer-motion';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      {/*
        Framer Motion writes transforms straight to inline styles, so the
        `prefers-reduced-motion` block in globals.css cannot reach it. This
        makes every `motion.*` element in the app honour the OS setting:
        transform and layout animations are skipped, opacity fades are kept
        (they are not a vestibular trigger and carry the "something changed"
        signal the springs were providing).
      */}
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </SessionProvider>
  );
}
