import { AuthGuard } from '@/components/auth/auth-guard';
import { ErrorBoundary } from '@/components/feedback/error-boundary';
import { AppShell } from '@/components/layout/app-shell';
import { MasterProvider } from '@/components/providers/master-provider';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <AuthGuard>
        <MasterProvider>
          <AppShell>{children}</AppShell>
        </MasterProvider>
      </AuthGuard>
    </ErrorBoundary>
  );
}
