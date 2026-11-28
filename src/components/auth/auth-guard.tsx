'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ShieldAlert } from 'lucide-react';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth-store';
import { Button, EmptyState, Skeleton } from '@/components/ui';

export interface AuthGuardProps {
  children: React.ReactNode;
  requiredPermissions?: string[];
  redirectTo?: string;
}

const emptySubscribe = () => () => {};

export function AuthGuard({
  children,
  requiredPermissions = [],
  redirectTo = '/login',
}: AuthGuardProps) {
  const router = useRouter();
  const { token, user, setSession } = useAuthStore();
  const isClient = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  // Hydrate fresh user profile & permissions from /auth/me
  const meQuery = useQuery({
    queryKey: ['auth-me', token],
    queryFn: () => authService.getMe(),
    enabled: Boolean(isClient && token),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  React.useEffect(() => {
    if (meQuery.data && token) {
      setSession(meQuery.data, token);
    }
  }, [meQuery.data, token, setSession]);

  React.useEffect(() => {
    if (isClient && !token) {
      router.replace(redirectTo);
    }
  }, [isClient, token, redirectTo, router]);

  if (!isClient || !token) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (requiredPermissions.length > 0) {
    const userPerms = new Set(user?.permissions ?? []);
    const hasAll = requiredPermissions.every((perm) => userPerms.has(perm));
    if (!hasAll) {
      return (
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6 text-amber-500" />}
          title="Access Restricted"
          description="You do not have the required permissions to view this section."
          action={
            <Button variant="outline" size="sm" onClick={() => router.push('/dashboard')}>
              Return to Dashboard
            </Button>
          }
        />
      );
    }
  }

  return <>{children}</>;
}
