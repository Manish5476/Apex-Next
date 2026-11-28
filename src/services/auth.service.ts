import { apiClient } from '@/lib/api/client';
import type { AuthUser } from '@/store/auth-store';
import { masterCrypto } from '@/lib/master-cache/crypto';
import { masterStore } from '@/services/master-store';
import { masterSignalClient } from '@/lib/master-cache/signal-client';

export interface LoginPayload {
  email: string;
  password: string;
  organizationSlug?: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  organizationName: string;
  phone?: string;
}

export interface AuthSessionResult {
  token: string;
  refreshToken?: string;
  cacheKey?: string;
  user: AuthUser;
}

function unwrapAuthPayload(raw: unknown): AuthSessionResult {
  const root = (raw ?? {}) as {
    token?: string;
    accessToken?: string;
    refreshToken?: string;
    cacheKey?: string;
    user?: AuthUser;
    data?: {
      token?: string;
      accessToken?: string;
      refreshToken?: string;
      cacheKey?: string;
      user?: AuthUser;
    };
  };
  const payload = root.data ?? root;
  const token = payload.token ?? payload.accessToken ?? '';
  const user = payload.user as AuthUser;
  return {
    token,
    refreshToken: payload.refreshToken,
    cacheKey: payload.cacheKey,
    user,
  };
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthSessionResult> {
    const res = await apiClient.post('/auth/login', payload);
    const result = unwrapAuthPayload(res.data);
    if (result.cacheKey && result.user?._id && result.user?.organizationId && typeof window !== 'undefined') {
      await masterCrypto.setKeyFromBase64(result.cacheKey, result.user.organizationId, result.user._id);
    }
    return result;
  },

  async register(payload: RegisterPayload): Promise<AuthSessionResult> {
    const cleanOrg = payload.organizationName.trim();
    const shopPrefix = cleanOrg
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 6) || 'APEX';
    const uniqueShopId = `${shopPrefix}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    await apiClient.post('/organizations', {
      organizationName: cleanOrg,
      uniqueShopId,
      primaryEmail: payload.email.trim(),
      primaryPhone: payload.phone?.trim() || '9999999999',
      ownerName: payload.name.trim(),
      ownerEmail: payload.email.trim(),
      ownerPassword: payload.password,
    });

    return this.login({
      email: payload.email.trim(),
      password: payload.password,
      organizationSlug: uniqueShopId,
    });
  },

  async forgotPassword(email: string): Promise<void> {
    await apiClient.post('/auth/forgot-password', { email });
  },

  async resetPassword(token: string, password: string): Promise<void> {
    await apiClient.patch(`/auth/reset-password/${token}`, { password });
  },

  async verifyEmail(token: string): Promise<void> {
    await apiClient.get(`/auth/verify-email/${token}`);
  },

  async sendVerificationEmail(): Promise<void> {
    await apiClient.post('/auth/send-verification-email');
  },

  async updateMyPassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiClient.patch('/auth/update-my-password', { currentPassword, newPassword });
  },

  async getMe(): Promise<AuthUser> {
    const res = await apiClient.get('/auth/me');
    const root = (res.data ?? {}) as { data?: AuthUser; user?: AuthUser };
    return (root.data ?? root.user ?? res.data) as AuthUser;
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Clear local session regardless of network failure
    } finally {
      masterSignalClient.stop();
      await masterStore.destroySession({ wipeDb: true });
    }
  },

  async logoutAll(): Promise<void> {
    try {
      await apiClient.post('/auth/logout-all');
    } finally {
      masterSignalClient.stop();
      await masterStore.destroySession({ wipeDb: true });
    }
  },
};
