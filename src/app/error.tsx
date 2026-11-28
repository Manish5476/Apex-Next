'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertOctagon, RefreshCw, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-secondary)] px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/12 text-red-500">
        <AlertOctagon className="h-7 w-7" />
      </div>
      <p className="text-xs font-bold uppercase tracking-widest text-red-500">
        500 — Application Error
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
        Something went wrong
      </h1>
      <p className="mt-2 max-w-md text-sm text-[var(--text-secondary)]">
        {error.message || 'An unexpected server or rendering error occurred.'}
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Button variant="outline" onClick={reset}>
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
        <Button variant="gradient" asChild>
          <Link href="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </Button>
      </div>
    </div>
  );
}
