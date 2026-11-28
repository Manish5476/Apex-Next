import { env } from './env';

/**
 * Central application configuration.
 * Keeps defaults, storage keys, and formatting rules in one place.
 */
export const APP_CONFIG = {
  name: env.appName,
  version: '0.1.0',
  description: 'Apex Infinity Modular Enterprise Platform',
  api: {
    baseUrl: env.apiUrl,
    socketUrl: env.socketUrl,
    timeoutMs: 45_000,
    retryCount: 1,
  },
  pagination: {
    defaultPageSize: 25,
    pageSizeOptions: [10, 25, 50, 100] as const,
    infiniteBlockSize: 50,
  },
  locale: {
    defaultLocale: 'en-IN',
    defaultCurrency: 'INR',
    dateFormat: 'dd MMM yyyy',
  },
  storageKeys: {
    theme: 'apex-next-theme',
    auth: 'apex-next-auth',
    navMode: 'apex-next-nav-mode',
    tabs: 'apex-next-tabs',
    gridStatePrefix: 'apex-next-grid:',
  },
} as const;
