'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { APP_CONFIG } from '@/config/app.config';

export interface AuthUser {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role?: string | { name?: string };
  roles?: string[];
  isOwner?: boolean;
  isSuperAdmin?: boolean;
  organizationId?: string;
  permissions?: string[];
}

export function hasPermission(user: AuthUser | null | undefined, permission: string): boolean {
  if (!user) return false;
  if (user.isOwner || user.isSuperAdmin) return true;
  const roles = (user.roles ?? []).map((r) => r.toLowerCase());
  if (roles.includes('owner') || roles.includes('superadmin')) return true;
  const perms = user.permissions ?? [];
  return perms.includes('*') || perms.includes(permission);
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  refreshToken: string | null;
  setSession: (user: AuthUser, token: string, refreshToken?: string | null) => void;
  setToken: (token: string, refreshToken?: string | null) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      refreshToken: null,
      setSession: (user, token, refreshToken = null) =>
        set({ user, token, refreshToken }),
      setToken: (token, refreshToken) =>
        set((state) => ({
          token,
          refreshToken: refreshToken !== undefined ? refreshToken : state.refreshToken,
        })),
      clearSession: () => set({ user: null, token: null, refreshToken: null }),
    }),
    {
      name: APP_CONFIG.storageKeys.auth,
    }
  )
);
