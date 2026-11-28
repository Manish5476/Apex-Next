'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { Shield, KeyRound, LogOut, MailCheck, MonitorSmartphone } from 'lucide-react';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth-store';
import { useThemeStore } from '@/store/theme-store';
import { toast } from '@/store/toast-store';
import type { ApiError } from '@/types/api';
import { SchemaForm, type FormFieldConfig } from '@/components/form';
import { NavModeSwitcher } from '@/components/layout/nav-mode-switcher';
import {
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Switch,
} from '@/components/ui';
import { getInitials } from '@/lib/utils';

const passwordSchema = z
  .object({
    currentPassword: z.string().min(6, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type PasswordValues = z.infer<typeof passwordSchema>;

const PASSWORD_FIELDS: FormFieldConfig<PasswordValues>[] = [
  {
    name: 'currentPassword',
    label: 'Current Password',
    type: 'password',
    required: true,
    colSpan: 2,
  },
  {
    name: 'newPassword',
    label: 'New Password',
    type: 'password',
    required: true,
  },
  {
    name: 'confirmPassword',
    label: 'Confirm New Password',
    type: 'password',
    required: true,
  },
];

export default function SettingsPage() {
  const router = useRouter();
  const { user, clearSession } = useAuthStore();
  const { mode, toggleMode } = useThemeStore();
  const [logoutAllOpen, setLogoutAllOpen] = React.useState(false);
  const [loggingOutAll, setLoggingOutAll] = React.useState(false);
  const [sendingVerify, setSendingVerify] = React.useState(false);

  const roleName =
    typeof user?.role === 'string' ? user.role : user?.role?.name || 'Administrator';

  const handlePasswordUpdate = async (values: PasswordValues) => {
    try {
      await authService.updateMyPassword(values.currentPassword, values.newPassword);
      toast.success('Password updated successfully');
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error('Password update failed', apiErr.message);
    }
  };

  const handleSendVerification = async () => {
    setSendingVerify(true);
    try {
      await authService.sendVerificationEmail();
      toast.success('Verification email sent', 'Check your inbox for the verification link.');
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error('Failed to send email', apiErr.message);
    } finally {
      setSendingVerify(false);
    }
  };

  const handleLogoutAll = async () => {
    setLoggingOutAll(true);
    try {
      await authService.logoutAll();
      clearSession();
      toast.info('Signed out from all devices');
      router.replace('/login');
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error('Failed to revoke sessions', apiErr.message);
    } finally {
      setLoggingOutAll(false);
      setLogoutAllOpen(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Account & Security Settings
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Manage your profile, password, active sessions, and workspace preferences.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile & Verification Card */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[var(--accent-primary)]" />
              <CardTitle>Identity & Verification</CardTitle>
            </div>
            <CardDescription>Your authenticated organization profile</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex items-center gap-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4">
              <Avatar className="h-14 w-14">
                <AvatarFallback className="text-base">
                  {getInitials(user?.name || 'Apex User')}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-bold text-[var(--text-primary)]">
                  {user?.name || 'Apex User'}
                </p>
                <p className="truncate text-xs text-[var(--text-secondary)]">
                  {user?.email || '—'}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge>{roleName}</Badge>
                  <Badge variant="success">Active Session</Badge>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[var(--border-primary)] p-3.5">
              <div className="flex items-center gap-2.5">
                <MailCheck className="h-4 w-4 text-[var(--accent-primary)]" />
                <div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Email Verification
                  </p>
                  <p className="text-[11px] text-[var(--text-tertiary)]">
                    Send a fresh verification link to your email
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="xs"
                loading={sendingVerify}
                onClick={() => void handleSendVerification()}
              >
                Verify Email
              </Button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[var(--border-primary)] p-3.5">
              <div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">Dark Mode</p>
                <p className="text-[11px] text-[var(--text-tertiary)]">
                  Toggle light or dark workspace theme
                </p>
              </div>
              <Switch checked={mode === 'dark'} onCheckedChange={toggleMode} />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[var(--border-primary)] p-3.5">
              <div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">Navigation Mode</p>
                <p className="text-[11px] text-[var(--text-tertiary)]">
                  Switch between Route-based and Tab-based workspace
                </p>
              </div>
              <NavModeSwitcher />
            </div>
          </CardContent>
        </Card>

        {/* Password & Session Revocation */}
        <div className="flex flex-col gap-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[var(--accent-primary)]" />
                <CardTitle>Change Password</CardTitle>
              </div>
              <CardDescription>
                Update your account password using your current credentials
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SchemaForm
                schema={passwordSchema}
                fields={PASSWORD_FIELDS}
                onSubmit={handlePasswordUpdate}
                submitLabel="Update Password"
              />
            </CardContent>
          </Card>

          <Card className="border-red-500/25">
            <CardHeader>
              <div className="flex items-center gap-2">
                <MonitorSmartphone className="h-4 w-4 text-red-500" />
                <CardTitle>Session Security</CardTitle>
              </div>
              <CardDescription>
                Revoke all active refresh tokens and sign out from every browser or device
              </CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <span className="text-xs text-[var(--text-secondary)]">
                Recommended if you suspect unauthorized access.
              </span>
              <Button variant="destructive" size="sm" onClick={() => setLogoutAllOpen(true)}>
                <LogOut className="h-3.5 w-3.5" />
                Sign Out All Devices
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={logoutAllOpen}
        onOpenChange={setLogoutAllOpen}
        title="Sign out from all devices?"
        description="This will invalidate every active session and return you to the login screen."
        confirmLabel="Sign Out All"
        variant="destructive"
        loading={loggingOutAll}
        onConfirm={handleLogoutAll}
      />
    </div>
  );
}
