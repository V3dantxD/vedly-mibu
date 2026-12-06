'use client';

import { useEffect } from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // The digest is the only handle on the server-side stack in production.
  useEffect(() => {
    console.error('[error]', error.digest ?? '(no digest)', error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60dvh] px-6 text-center space-y-4">
      <div className="w-16 h-16 rounded-full bg-danger-subtle flex items-center justify-center">
        <AlertCircle size={28} className="text-danger-foreground" aria-hidden="true" />
      </div>
      <h2 className="text-xl font-bold tracking-tight">Something went wrong</h2>
      {/* `error.message` was rendered here. Next masks server errors in
          production, but client-thrown errors pass through verbatim — a
          Mongoose validation string or stack fragment is both bad UX and an
          information leak. */}
      <p className="text-sm text-muted-foreground max-w-xs">
        We couldn&apos;t load this page. Retrying usually fixes it.
      </p>
      {error.digest && (
        <p className="text-xs text-muted-foreground/70 font-mono">Reference: {error.digest}</p>
      )}
      <Button variant="contrast" onClick={() => reset()}>
        Try again
      </Button>
    </div>
  );
}
