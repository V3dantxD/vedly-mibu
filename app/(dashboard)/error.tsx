'use client';

import { useEffect } from 'react';
import { RefreshCw, Home, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[dashboard-error]', error.digest ?? '(no digest)', error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60dvh] px-6 text-center space-y-5">
      <div className="w-16 h-16 rounded-2xl bg-danger-subtle flex items-center justify-center">
        <AlertCircle size={28} className="text-danger-foreground" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <h2 className="text-xl font-bold tracking-tight text-foreground">
          Something went wrong
        </h2>
        <p className="text-sm text-muted-foreground max-w-xs mx-auto">
          We couldn&apos;t load this page. Retrying usually fixes it.
        </p>
        {error.digest && (
          <p className="text-xs text-muted-foreground/70 font-mono pt-1">
            Reference: {error.digest}
          </p>
        )}
      </div>
      <div className="flex gap-3">
        <Button variant="contrast" onClick={() => reset()}>
          <RefreshCw size={16} aria-hidden="true" /> Try again
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">
            <Home size={16} aria-hidden="true" /> Home
          </Link>
        </Button>
      </div>
    </div>
  );
}
