'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Building2, Lock, Mail, User } from 'lucide-react';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth-store';
import { toast } from '@/store/toast-store';
import type { ApiError } from '@/types/api';
import { AuthShell } from '@/components/auth/auth-shell';
import { Button, Input, Label } from '@/components/ui';

const registerSchema = z
  .object({
    name: z.string().min(2, 'Full name is required'),
    organizationName: z.string().min(2, 'Organization name is required'),
    email: z.string().email('Enter a valid work email'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
  });

  const onSubmit = async (values: RegisterValues) => {
    setServerError(null);
    try {
      const session = await authService.register({
        name: values.name.trim(),
        organizationName: values.organizationName.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      if (session.token && session.user) {
        setSession(session.user, session.token, session.refreshToken);
        toast.success('Workspace created successfully');
        router.replace('/dashboard');
      } else {
        toast.success('Account created! Please sign in.');
        router.replace('/login');
      }
    } catch (err) {
      const apiErr = err as ApiError;
      const msg = apiErr.message || 'Registration failed. Please try again.';
      setServerError(msg);
      toast.error('Registration failed', msg);
    }
  };

  return (
    <AuthShell
      title="Create your workspace"
      subtitle="Set up your organization and administrator account in seconds"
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
          <Label htmlFor="reg-name" required>
            Full Name
          </Label>
          <Input
            id="reg-name"
            placeholder="Alex Morgan"
            leftIcon={<User className="h-4 w-4" />}
            error={Boolean(errors.name)}
            {...register('name')}
          />
          {errors.name && (
            <span className="text-xs text-[var(--color-error)]">{errors.name.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="reg-org" required>
            Organization Name
          </Label>
          <Input
            id="reg-org"
            placeholder="Apex Global Corp"
            leftIcon={<Building2 className="h-4 w-4" />}
            error={Boolean(errors.organizationName)}
            {...register('organizationName')}
          />
          {errors.organizationName && (
            <span className="text-xs text-[var(--color-error)]">
              {errors.organizationName.message}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="reg-email" required>
            Work Email
          </Label>
          <Input
            id="reg-email"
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reg-pass" required>
              Password
            </Label>
            <Input
              id="reg-pass"
              type="password"
              autoComplete="new-password"
              placeholder="Min 8 chars"
              leftIcon={<Lock className="h-4 w-4" />}
              error={Boolean(errors.password)}
              {...register('password')}
            />
            {errors.password && (
              <span className="text-xs text-[var(--color-error)]">{errors.password.message}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reg-confirm" required>
              Confirm
            </Label>
            <Input
              id="reg-confirm"
              type="password"
              autoComplete="new-password"
              placeholder="Repeat password"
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
        </div>

        <Button type="submit" variant="gradient" size="lg" loading={isSubmitting} className="mt-2 w-full">
          Create Workspace
          <ArrowRight className="h-4 w-4" />
        </Button>

        <div className="border-t border-[var(--border-primary)] pt-4 text-center text-xs text-[var(--text-secondary)]">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-[var(--accent-primary)] hover:underline">
            Sign in
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}
