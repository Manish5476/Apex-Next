'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { authService } from '@/services/auth.service';
import type { ApiError } from '@/types/api';
import { AuthShell } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui';

function VerifyEmailContent() {
  const params = useParams<{ token: string }>();

  const query = useQuery({
    queryKey: ['verify-email', params.token],
    queryFn: async () => {
      await authService.verifyEmail(params.token);
      return true;
    },
    retry: false,
  });

  return (
    <AuthShell title="Email Verification" subtitle="Confirming your Apex Infinity email address">
      <div className="flex flex-col items-center gap-4 py-6 text-center">
        {query.isLoading ? (
          <>
            <Loader2 className="h-8 w-8 animate-spin text-[var(--accent-primary)]" />
            <p className="text-sm font-medium text-[var(--text-secondary)]">
              Verifying your email token...
            </p>
          </>
        ) : query.isError ? (
          <>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/12 text-red-500">
              <XCircle className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">Verification failed</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {(query.error as unknown as ApiError)?.message ||
                'The verification link is invalid or expired.'}
            </p>
            <Button variant="outline" size="sm" asChild>
              <Link href="/login">Back to Sign In</Link>
            </Button>
          </>
        ) : (
          <>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-500">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">Email verified!</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Your email address is now verified and your account is fully active.
            </p>
            <Button variant="gradient" size="sm" asChild>
              <Link href="/dashboard">Open Dashboard</Link>
            </Button>
          </>
        )}
      </div>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-[var(--bg-secondary)]" />}>
      <VerifyEmailContent />
    </React.Suspense>
  );
}
