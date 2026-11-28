'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Menu,
  Search,
  Bell,
  Sun,
  Moon,
  LogOut,
  User as UserIcon,
  Settings,
  ChevronDown,
} from 'lucide-react';
import { useThemeStore } from '@/store/theme-store';
import { useAuthStore } from '@/store/auth-store';
import { authService } from '@/services/auth.service';
import { getInitials } from '@/lib/utils';
import { NavModeSwitcher } from './nav-mode-switcher';
import { MasterSyncStatus } from '@/components/master/master-sync-status';
import {
  Avatar,
  AvatarFallback,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui';

interface HeaderProps {
  onOpenCommandPalette: () => void;
}

export function Header({ onOpenCommandPalette }: HeaderProps) {
  const router = useRouter();
  const { mode, toggleMode, toggleSidebarPinned, setMobileSidebarOpen } = useThemeStore();
  const { user, clearSession } = useAuthStore();

  const roleName = user?.isOwner
    ? 'Owner'
    : user?.isSuperAdmin
      ? 'Super Admin'
      : (typeof user?.role === 'string' ? user.role : user?.role?.name) ||
        user?.roles?.[0] ||
        'User';

  const handleLogout = () => {
    void authService.logout();
    clearSession();
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-[58px] w-full items-center justify-between gap-3 border-b border-[color-mix(in_srgb,var(--border-primary)_70%,transparent)] bg-[color-mix(in_srgb,var(--bg-primary)_88%,transparent)] px-4 backdrop-blur-xl shadow-[0_4px_20px_-2px_rgba(0,0,0,0.04)]">
      {/* Left: Sidebar Toggle + Brand */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => {
            if (window.innerWidth < 1024) {
              setMobileSidebarOpen(true);
            } else {
              toggleSidebarPinned();
            }
          }}
          aria-label="Toggle sidebar"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>

        <Link href="/dashboard" className="flex items-center gap-2.5 group">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[image:var(--accent-gradient)] text-white shadow-md shadow-indigo-500/25 transition-transform group-hover:scale-105">
            <svg viewBox="0 0 32 32" fill="none" className="h-4.5 w-4.5">
              <path
                d="M4 28L16 4L28 28"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M8.5 20L23.5 20"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <span className="hidden sm:inline-block text-base font-extrabold tracking-tight bg-[image:var(--accent-gradient)] bg-clip-text text-transparent">
            Apex <span className="font-normal opacity-85">Next</span>
          </span>
        </Link>
      </div>

      {/* Right: Sync Status, Mode Switcher, Search, Theme, Notifications, Profile */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="hidden xl:flex">
          <MasterSyncStatus />
        </div>
        <NavModeSwitcher />

        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Open global search"
          className="flex h-9 items-center gap-2 rounded-full border border-[var(--border-primary)] bg-[var(--bg-secondary)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
        >
          <Search className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
          <span className="hidden lg:inline mr-4">Search...</span>
          <kbd className="hidden lg:inline-flex items-center rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-tertiary)]">
            Ctrl K
          </kbd>
        </button>

        <button
          type="button"
          onClick={toggleMode}
          aria-label={`Switch to ${mode === 'dark' ? 'light' : 'dark'} mode`}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          {mode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <button
          type="button"
          aria-label="Notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-[var(--bg-primary)]">
            2
          </span>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex h-9 items-center gap-2 rounded-full border border-[var(--border-primary)] bg-[var(--bg-secondary)] pl-1 pr-2.5 hover:bg-[var(--bg-tertiary)] transition-colors cursor-pointer"
            >
              <Avatar className="h-7 w-7">
                <AvatarFallback>{getInitials(user?.name || 'Apex Admin')}</AvatarFallback>
              </Avatar>
              <div className="hidden sm:flex flex-col items-start leading-tight">
                <span className="text-xs font-semibold text-[var(--text-primary)] max-w-[100px] truncate">
                  {user?.name || 'Apex Admin'}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
                  {roleName}
                </span>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {user?.name || 'Apex Admin'}
                </span>
                <span className="text-xs font-normal text-[var(--text-tertiary)] truncate">
                  {user?.email || 'admin@apex.local'}
                </span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push('/settings')}>
              <UserIcon className="h-4 w-4 text-[var(--text-tertiary)]" />
              <span>Account & Profile</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push('/settings')}>
              <Settings className="h-4 w-4 text-[var(--text-tertiary)]" />
              <span>Workspace Settings</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-red-500 focus:text-red-500">
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
