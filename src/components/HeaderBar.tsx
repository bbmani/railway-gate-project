'use client';

import { Moon, RefreshCw, Sun, TrainFront } from 'lucide-react';
import type { GateConfig, Locale } from '@/types/gate';
import { TRANSLATIONS } from '@/lib/i18n/translations';

interface HeaderBarProps {
  gate: GateConfig;
  locale: Locale;
  onToggleLocale: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  secondsSinceUpdate: number;
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function HeaderBar({
  gate,
  locale,
  onToggleLocale,
  isDark,
  onToggleTheme,
  secondsSinceUpdate,
  isRefreshing,
  onRefresh,
}: HeaderBarProps) {
  const t = TRANSLATIONS[locale];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#090d16]/90">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm dark:bg-sky-500/20 dark:text-sky-300">
            <TrainFront className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold tracking-wide text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {gate.code}
              </span>
              <h1 className="truncate text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                {locale === 'ta' ? gate.nameTa : gate.nameEn}
              </h1>
            </div>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {locale === 'ta' ? gate.landmarkTa : gate.landmarkEn}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleLocale}
            aria-label="Toggle language between English and Tamil"
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            {locale === 'en' ? 'தமிழ்' : 'EN'}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle dark or light theme"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            title={t.updatedAgo(secondsSinceUpdate)}
            aria-label={t.refresh}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
            />
          </button>
        </div>
      </div>
    </header>
  );
}
