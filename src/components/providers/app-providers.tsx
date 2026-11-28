'use client';

import * as React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/toast';
import { createQueryClient } from '@/lib/query/query-client';
import { resolveThemeMode, useThemeStore } from '@/store/theme-store';

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(() => createQueryClient());
  const mode = useThemeStore((s) => s.mode);

  React.useEffect(() => {
    const applyTheme = () => {
      const resolved = resolveThemeMode(mode);
      const root = document.documentElement;
      root.classList.toggle('dark', resolved === 'dark');
      root.setAttribute('data-theme', resolved);
    };

    applyTheme();

    if (mode !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [mode]);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={300}>
        {children}
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
