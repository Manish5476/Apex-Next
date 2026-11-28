'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Building2, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth-store';
import { toast } from '@/store/toast-store';
import type { ApiError } from '@/types/api';
import { AuthShell } from '@/components/auth/auth-shell';
import { Button, Input, Label } from '@/components/ui';

const loginSchema = z.object({
  email: z.string().email('Enter a valid work email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  organizationSlug: z.string().optional(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const [showPassword, setShowPassword] = React.useState(false);
  const [showOrgField, setShowOrgField] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      email: '',
      password: '',
      organizationSlug: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const payload = {
        email: values.email.trim(),
        password: values.password,
        ...(values.organizationSlug?.trim()
          ? { organizationSlug: values.organizationSlug.trim() }
          : {}),
      };
      const session = await authService.login(payload);
      if (!session.token || !session.user) {
        const msg = 'Authentication succeeded but session payload was incomplete.';
        setServerError(msg);
        toast.error('Sign in failed', msg);
        return;
      }
      setSession(session.user, session.token, session.refreshToken);
      toast.success(`Welcome back, ${session.user.name}`);
      router.replace('/dashboard');
    } catch (err) {
      const apiErr = err as ApiError;
      const msg = apiErr.message || 'Invalid credentials. Please try again.';
      setServerError(msg);
      toast.error('Sign in failed', msg);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your Apex Infinity organization workspace"
    >
      <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate className="flex flex-col gap-4">
        {serverError && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-400"
          >
            {serverError}
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="login-email" required>
            Work Email
          </Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="alex@enterprise.com"
            leftIcon={<Mail className="h-4 w-4" />}
            error={Boolean(errors.email)}
            {...register('email')}
          />
          {errors.email && (
            <span className="text-xs text-[var(--color-error)]">{errors.email.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password" required>
              Password
            </Label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="••••••••••••"
            leftIcon={<Lock className="h-4 w-4" />}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
            error={Boolean(errors.password)}
            {...register('password')}
          />
          {errors.password && (
            <span className="text-xs text-[var(--color-error)]">{errors.password.message}</span>
          )}
        </div>

        {showOrgField ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="login-org">Workspace / Organization Slug</Label>
            <Input
              id="login-org"
              type="text"
              placeholder="e.g. apex-hq"
              leftIcon={<Building2 className="h-4 w-4" />}
              {...register('organizationSlug')}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowOrgField(true)}
            className="self-start text-xs font-medium text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            + Specify organization workspace
          </button>
        )}

        <Button type="submit" variant="gradient" size="lg" loading={isSubmitting} className="mt-2 w-full">
          Sign In to Workspace
          <ArrowRight className="h-4 w-4" />
        </Button>

        <div className="border-t border-[var(--border-primary)] pt-4 text-center text-xs text-[var(--text-secondary)]">
          New organization?{' '}
          <Link href="/register" className="font-semibold text-[var(--accent-primary)] hover:underline">
            Create an enterprise account
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}
