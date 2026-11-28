export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface ThemeTokenPalette {
  bgPrimary: string;
  bgSecondary: string;
  bgTertiary: string;
  surfaceCard: string;
  surfaceElevated: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  borderPrimary: string;
  borderSecondary: string;
  accentPrimary: string;
  accentHover: string;
  accentForeground: string;
}

export const DESIGN_TOKENS: Record<ResolvedTheme, ThemeTokenPalette> = {
  light: {
    bgPrimary: '#ffffff',
    bgSecondary: '#f8fafc',
    bgTertiary: '#f1f5f9',
    surfaceCard: '#ffffff',
    surfaceElevated: '#ffffff',
    textPrimary: '#0f172a',
    textSecondary: '#475569',
    textTertiary: '#64748b',
    borderPrimary: '#e2e8f0',
    borderSecondary: '#cbd5e1',
    accentPrimary: '#4f46e5',
    accentHover: '#4338ca',
    accentForeground: '#ffffff',
  },
  dark: {
    bgPrimary: '#090d16',
    bgSecondary: '#0f1623',
    bgTertiary: '#161f30',
    surfaceCard: '#111827',
    surfaceElevated: '#172033',
    textPrimary: '#f8fafc',
    textSecondary: '#cbd5e1',
    textTertiary: '#94a3b8',
    borderPrimary: '#1e293b',
    borderSecondary: '#334155',
    accentPrimary: '#6366f1',
    accentHover: '#818cf8',
    accentForeground: '#ffffff',
  },
};

export const STATUS_TOKENS = {
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#0ea5e9',
} as const;
