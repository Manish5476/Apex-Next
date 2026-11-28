import axios, {
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import { APP_CONFIG } from '@/config/app.config';
import { useAuthStore } from '@/store/auth-store';
import { masterCrypto } from '@/lib/master-cache/crypto';
import type { ApiError, ListQueryParams } from '@/types/api';

export type { ApiError };

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retryCount?: number;
  _isRefreshRetry?: boolean;
}

const MAX_GET_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 350;

let isRefreshing = false;
let refreshWaitQueue: Array<(token: string | null) => void> = [];

function flushRefreshQueue(token: string | null): void {
  refreshWaitQueue.forEach((resolve) => resolve(token));
  refreshWaitQueue = [];
}

function generateRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Normalizes any Axios or runtime error into a predictable `ApiError`.
 */
export function normalizeApiError(error: unknown): ApiError {
  if (axios.isCancel(error)) {
    return {
      status: 0,
      code: 'REQUEST_CANCELLED',
      message: 'Request was cancelled',
      isCancelled: true,
      isNetworkError: false,
      timestamp: new Date().toISOString(),
    };
  }

  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<{
      message?: string;
      error?: string | { code?: string; message?: string; details?: unknown };
      code?: string;
      errors?: unknown;
    }>;
    const status = axiosErr.response?.status ?? 0;
    const isTimeout = axiosErr.code === 'ECONNABORTED' || axiosErr.code === 'ETIMEDOUT';
    const isNetworkError = !axiosErr.response && axiosErr.code !== 'ERR_CANCELED';
    const data = axiosErr.response?.data;
    const nestedError = typeof data?.error === 'object' && data.error !== null ? data.error : undefined;
    const serverMessage =
      data?.message ||
      (typeof data?.error === 'string' ? data.error : nestedError?.message);
    const serverCode = data?.code || nestedError?.code;
    const serverDetails = data?.errors ?? nestedError?.details ?? data;

    return {
      status,
      code: serverCode || axiosErr.code || `HTTP_${status || 'ERR'}`,
      message:
        serverMessage ||
        (isTimeout
          ? 'Request timed out — the server may be waking up. Please try again.'
          : isNetworkError
            ? 'Network error. Please check your connection or backend URL.'
            : axiosErr.message),
      details: serverDetails,
      isCancelled: false,
      isNetworkError,
      timestamp: new Date().toISOString(),
    };
  }

  const fallback = error as Partial<ApiError>;
  return {
    status: fallback?.status ?? 500,
    code: fallback?.code ?? 'UNKNOWN_ERROR',
    message: fallback?.message ?? 'An unexpected error occurred',
    details: fallback?.details,
    isCancelled: Boolean(fallback?.isCancelled),
    isNetworkError: Boolean(fallback?.isNetworkError),
    timestamp: new Date().toISOString(),
  };
}

/**
 * Converts `ListQueryParams` into flat backend query parameters.
 */
export function serializeListParams(params?: ListQueryParams): Record<string, unknown> {
  if (!params) return {};
  const query: Record<string, unknown> = {};

  if (params.page !== undefined) query.page = params.page;
  if (params.limit !== undefined) query.limit = params.limit;
  if (params.sortBy) query.sortBy = params.sortBy;
  if (params.sortOrder) query.sortOrder = params.sortOrder;
  if (params.search?.trim()) query.search = params.search.trim();

  if (params.filters) {
    for (const [key, val] of Object.entries(params.filters)) {
      if (val === undefined || val === null || val === '') continue;
      if (Array.isArray(val) && val.length === 0) continue;
      query[key] = Array.isArray(val) ? val.join(',') : val;
    }
  }

  return query;
}

export function createAbortController(): AbortController {
  return new AbortController();
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: APP_CONFIG.api.baseUrl,
  timeout: APP_CONFIG.api.timeoutMs,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  config.headers.set('X-Request-Id', generateRequestId());

  if (typeof window !== 'undefined') {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (axios.isCancel(error)) {
      return Promise.reject(normalizeApiError(error));
    }

    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;

    // 1. Single-flight 401 token refresh
    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._isRefreshRetry &&
      !originalRequest.url?.includes('/auth/refresh-token') &&
      !originalRequest.url?.includes('/auth/login') &&
      typeof window !== 'undefined'
    ) {
      const refreshToken = useAuthStore.getState().refreshToken;
      if (!refreshToken) {
        useAuthStore.getState().clearSession();
        return Promise.reject(normalizeApiError(error));
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshWaitQueue.push((newToken) => {
            if (!newToken) {
              reject(normalizeApiError(error));
              return;
            }
            originalRequest._isRefreshRetry = true;
            originalRequest.headers.set('Authorization', `Bearer ${newToken}`);
            resolve(apiClient(originalRequest));
          });
        });
      }

      isRefreshing = true;
      try {
        const refreshRes = await axios.post<{
          token?: string;
          accessToken?: string;
          refreshToken?: string;
          cacheKey?: string;
          data?: { token?: string; accessToken?: string; refreshToken?: string; cacheKey?: string };
        }>(
          `${APP_CONFIG.api.baseUrl}/auth/refresh-token`,
          { refreshToken },
          { withCredentials: true }
        );
        const payload = refreshRes.data?.data ?? refreshRes.data;
        const newToken = payload?.token ?? payload?.accessToken ?? null;
        if (!newToken) {
          throw new Error('Refresh response missing token');
        }
        useAuthStore.getState().setToken(newToken, payload?.refreshToken);
        const currentUser = useAuthStore.getState().user;
        if (payload?.cacheKey && currentUser?._id && currentUser?.organizationId) {
          await masterCrypto.setKeyFromBase64(
            payload.cacheKey,
            currentUser.organizationId,
            currentUser._id
          );
        }
        flushRefreshQueue(newToken);
        originalRequest._isRefreshRetry = true;
        originalRequest.headers.set('Authorization', `Bearer ${newToken}`);
        return apiClient(originalRequest);
      } catch {
        flushRefreshQueue(null);
        masterCrypto.destroyKey();
        useAuthStore.getState().clearSession();
        return Promise.reject(normalizeApiError(error));
      } finally {
        isRefreshing = false;
      }
    }

    // 2. Exponential-backoff retry for idempotent GETs on network/5xx errors
    const isIdempotentGet = originalRequest?.method?.toUpperCase() === 'GET';
    const isTransient = !error.response || (status !== undefined && status >= 500);
    const retryCount = originalRequest?._retryCount ?? 0;

    if (originalRequest && isIdempotentGet && isTransient && retryCount < MAX_GET_RETRIES) {
      originalRequest._retryCount = retryCount + 1;
      const delayMs = RETRY_BASE_DELAY_MS * Math.pow(2, retryCount);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return apiClient(originalRequest);
    }

    return Promise.reject(normalizeApiError(error));
  }
);
