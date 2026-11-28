'use client';

import * as React from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { authService } from '@/services/auth.service';
import type { ApiError } from '@/types/api';
import { AuthShell } from '@/components/auth/auth-shell';
import { Button, Input, Label } from '@/components/ui';

const forgotSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

type ForgotValues = z.infer<typeof forgotSchema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = async (values: ForgotValues) => {
    setServerError(null);
    try {
      await authService.forgotPassword(values.email.trim());
      setSent(true);
    } catch (err) {
      const apiErr = err as ApiError;
      setServerError(apiErr.message || 'Unable to send reset link right now.');
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your work email and we will send recovery instructions"
    >
      {sent ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-500">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-[var(--text-primary)]">Check your inbox</h3>
          <p className="text-xs text-[var(--text-secondary)]">
            If an account exists for that email, a password reset link has been dispatched.
          </p>
          <Button variant="outline" size="sm" asChild className="mt-2">
            <Link href="/login">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Sign In
            </Link>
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
            <Label htmlFor="fp-email" required>
              Work Email
            </Label>
            <Input
              id="fp-email"
              type="email"
              placeholder="alex@enterprise.com"
              leftIcon={<Mail className="h-4 w-4" />}
              error={Boolean(errors.email)}
              {...register('email')}
            />
            {errors.email && (
              <span className="text-xs text-[var(--color-error)]">{errors.email.message}</span>
            )}
          </div>

          <Button type="submit" variant="gradient" size="lg" loading={isSubmitting} className="w-full">
            Send Reset Instructions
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
