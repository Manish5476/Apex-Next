'use client';

import * as React from 'react';
import { ShieldCheck, Layers, Activity, Sun, Moon } from 'lucide-react';
import { useThemeStore } from '@/store/theme-store';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  const { mode, toggleMode } = useThemeStore();

  return (
    <div className="grid min-h-screen w-full grid-cols-1 lg:grid-cols-12 bg-[var(--bg-secondary)]">
      {/* Left: Executive Architectural Showcase */}
      <div className="relative hidden lg:flex lg:col-span-6 flex-col justify-between overflow-hidden bg-[#060913] p-12 text-white">
        {/* Ambient Radial Glow & Grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(79,70,229,0.28),transparent_45%),radial-gradient(circle_at_80%_80%,rgba(6,182,212,0.18),transparent_45%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07] bg-[linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] bg-[size:40px_40px]"
        />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[image:var(--accent-gradient)] text-white shadow-lg shadow-indigo-500/30">
            <svg viewBox="0 0 32 32" fill="none" className="h-5 w-5">
              <path
                d="M4 28L16 4L28 28"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M8.5 20L23.5 20" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight">Apex Infinity</span>
            <p className="text-[11px] uppercase tracking-widest text-slate-400">
              Enterprise Operating System
            </p>
          </div>
        </div>

        {/* Hero Messaging */}
        <div className="relative z-10 max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-indigo-300 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            TypeScript Modular Monolith • v2.0
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight leading-[1.15] text-white">
            Command your entire enterprise from one unified workspace.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Built for high-velocity teams managing multi-branch inventory, workforce operations,
            real-time accounting ledgers, and customer relationships at scale.
          </p>

          <div className="grid grid-cols-1 gap-3 pt-2">
            <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 backdrop-blur-sm">
              <ShieldCheck className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-white">Zero-Trust RBAC & Sessions</p>
                <p className="text-xs text-slate-400">
                  Scoped permissions, single-flight token rotation, and full session auditability.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 backdrop-blur-sm">
              <Layers className="h-5 w-5 text-cyan-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-white">Dual-Mode Workspace</p>
                <p className="text-xs text-slate-400">
                  Switch seamlessly between standard routing and browser-style multi-tab workflows.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Telemetry */}
        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-slate-400">
          <span className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-emerald-400" />
            All core services operational
          </span>
          <span>© 2026 Apex Infinity</span>
        </div>
      </div>

      {/* Right: Form Canvas */}
      <div className="relative flex lg:col-span-6 flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <button
          type="button"
          onClick={toggleMode}
          aria-label="Toggle theme"
          className="absolute right-6 top-6 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-primary)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          {mode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="mx-auto w-full max-w-md">
          <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-6 sm:p-8 shadow-[var(--shadow-elevated)]">
            <div className="mb-6 space-y-1">
              <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                {title}
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
