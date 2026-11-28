'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, CheckCircle2, Lock } from 'lucide-react';
import { authService } from '@/services/auth.service';
import { toast } from '@/store/toast-store';
import type { ApiError } from '@/types/api';
import { AuthShell } from '@/components/auth/auth-shell';
import { Button, Input, Label } from '@/components/ui';

const resetSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ResetValues = z.infer<typeof resetSchema>;

function ResetPasswordContent() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [done, setDone] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
  });

  const onSubmit = async (values: ResetValues) => {
    setServerError(null);
    try {
      await authService.resetPassword(params.token, values.password);
      setDone(true);
      toast.success('Password reset successfully');
    } catch (err) {
      const apiErr = err as ApiError;
      setServerError(apiErr.message || 'Reset link may be invalid or expired.');
    }
  };

  return (
    <AuthShell
      title="Set new password"
      subtitle="Choose a strong password for your Apex Infinity account"
    >
      {done ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-500">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-[var(--text-primary)]">Password updated</h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Your password has been reset. You can now sign in with your new credentials.
          </p>
          <Button variant="gradient" size="sm" onClick={() => router.push('/login')} className="mt-2">
            Go to Sign In
          </Button>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate className="flex flex-col gap-4">
          {serverError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-400">
              {serverError}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="rp-pass" required>
              New Password
            </Label>
            <Input
              id="rp-pass"
              type="password"
              autoComplete="new-password"
              placeholder="Minimum 8 characters"
              leftIcon={<Lock className="h-4 w-4" />}
              error={Boolean(errors.password)}
              {...register('password')}
            />
            {errors.password && (
              <span className="text-xs text-[var(--color-error)]">{errors.password.message}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="rp-confirm" required>
              Confirm Password
            </Label>
            <Input
              id="rp-confirm"
              type="password"
              autoComplete="new-password"
              placeholder="Repeat new password"
              leftIcon={<Lock className="h-4 w-4" />}
              error={Boolean(errors.confirmPassword)}
              {...register('confirmPassword')}
            />
            {errors.confirmPassword && (
              <span className="text-xs text-[var(--color-error)]">
                {errors.confirmPassword.message}
              </span>
            )}
          </div>

          <Button type="submit" variant="gradient" size="lg" loading={isSubmitting} className="w-full">
            Update Password
          </Button>

          <Button variant="ghost" size="sm" asChild className="w-full">
            <Link href="/login">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Sign In
            </Link>
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-[var(--bg-secondary)]" />}>
      <ResetPasswordContent />
    </React.Suspense>
  );
}
