'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { APP_CONFIG } from '@/config/app.config';

export interface AuthUser {
  _id: string;
  name: string;
  email: string;
  role?: string | { name?: string };
  organizationId?: string;
  permissions?: string[];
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
