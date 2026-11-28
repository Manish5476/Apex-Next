'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Palette,
  Users,
  UserCheck,
  AlertCircle,
} from 'lucide-react';
import { apiClient } from '@/lib/api/client';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';

interface HealthResponse {
  status?: string;
  services?: {
    database?: string;
    server?: string;
  };
}

export default function DashboardPage() {
  const { data: health, isLoading, isError } = useQuery({
    queryKey: ['backend-health'],
    queryFn: async () => {
      const res = await apiClient.get<HealthResponse>('/health');
      return res.data;
    },
    retry: false,
  });

  const isBackendUp = health?.status === 'UP' || health?.services?.server === 'RUNNING';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Apex Next — Phase 1 Foundation
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Core routing, design system, buttons, workspace tabs, and TypeScript API layer are ready.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="outline" asChild>
            <Link href="/ui-kit">
              <Palette className="h-4 w-4" />
              Inspect UI Kit
            </Link>
          </Button>
          <Button variant="gradient" asChild>
            <Link href="/login">
              Sign In
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Status Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">Apex Framework API</CardTitle>
              <Activity className="h-4 w-4 text-[var(--accent-primary)]" />
            </div>
            <CardDescription>http://localhost:5000/api/v1</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Badge variant="secondary">Checking connection...</Badge>
            ) : isError || !isBackendUp ? (
              <Badge variant="warning">
                <AlertCircle className="h-3 w-3" />
                Not Connected (Start apex-framework)
              </Badge>
            ) : (
              <Badge variant="success">
                <CheckCircle2 className="h-3 w-3" />
                Connected & Healthy
              </Badge>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Phase 1 Architecture</CardTitle>
            <CardDescription>Next.js 16 + Tailwind v4 + Radix</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5">
            <Badge>App Router</Badge>
            <Badge variant="secondary">TanStack Query</Badge>
            <Badge variant="secondary">Zustand</Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Next Up: Phase 2 Modules</CardTitle>
            <CardDescription>Ready to build on top of this shell</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5">
            <Badge variant="outline">Customers</Badge>
            <Badge variant="outline">Employees (HRMS)</Badge>
            <Badge variant="outline">Products</Badge>
          </CardContent>
        </Card>
      </div>

      {/* Module Launchpad */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="hover:border-[var(--accent-primary)] transition-colors">
          <CardHeader>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--accent-primary)_12%,transparent)] text-[var(--accent-primary)] mb-2">
              <Palette className="h-5 w-5" />
            </div>
            <CardTitle>UI Kit & Design System</CardTitle>
            <CardDescription>
              All button variants, inputs, selects, switches, cards, badges, and dialogs.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="secondary" size="sm" asChild>
              <Link href="/ui-kit">
                Open UI Kit <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:border-[var(--accent-primary)] transition-colors">
          <CardHeader>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 mb-2">
              <Users className="h-5 w-5" />
            </div>
            <CardTitle>Customer Management</CardTitle>
            <CardDescription>
              Route shell & tab ready for Phase 2 CRUD, billing/shipping & credit limits.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" size="sm" asChild>
              <Link href="/customers">
                Open Customers <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:border-[var(--accent-primary)] transition-colors">
          <CardHeader>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 mb-2">
              <UserCheck className="h-5 w-5" />
            </div>
            <CardTitle>Employee Management (HRMS)</CardTitle>
            <CardDescription>
              Route shell & tab ready for Phase 2 staff directory, attendance & payroll.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" size="sm" asChild>
              <Link href="/employees">
                Open Employees <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
