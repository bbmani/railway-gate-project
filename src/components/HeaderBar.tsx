'use client';

import { useEffect, useState } from 'react';
import { Moon, RefreshCw, Sun, TrainFront } from 'lucide-react';
import type { GateConfig, GateDashboardPayload, Locale } from '@/types/gate';
import { TRANSLATIONS } from '@/lib/i18n/translations';
import { formatIstClock } from '@/lib/engine/time';
import { VoiceBriefingButton } from './VoiceBriefingButton';

interface HeaderBarProps {
  gate: GateConfig;
  dashboardData: GateDashboardPayload;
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
  dashboardData,
  locale,
  onToggleLocale,
  isDark,
  onToggleTheme,
  secondsSinceUpdate,
  isRefreshing,
  onRefresh,
}: HeaderBarProps) {
  const t = TRANSLATIONS[locale];
  const [clockText, setClockText] = useState(() =>
    formatIstClock(new Date().toISOString())
  );

  useEffect(() => {
    const id = setInterval(() => {
      setClockText(formatIstClock(new Date().toISOString()));
    }, 10000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="w-full shrink-0 px-4 pt-3 pb-2 sm:px-6 sm:pt-4">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        {/* Left: Apple Home style Room/Location Title */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="liquid-glass-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-slate-900 dark:text-sky-300">
            <TrainFront className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-white sm:text-lg">
                {locale === 'ta' ? gate.nameTa : gate.nameEn}
              </h1>
              <span className="hidden rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-bold tracking-wide text-slate-700 dark:bg-white/10 dark:text-slate-200 sm:inline-flex">
                {gate.code}
              </span>
            </div>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {locale === 'ta' ? gate.landmarkTa : gate.landmarkEn}
            </p>
          </div>
        </div>

        {/* Right: Liquid Glass Summary Pill Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="liquid-glass-pill hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200 md:flex">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            <span>{clockText} IST</span>
          </div>

          <VoiceBriefingButton data={dashboardData} locale={locale} />

          <button
            type="button"
            onClick={onToggleLocale}
            aria-label="Toggle language between English and Tamil"
            className="liquid-glass-pill rounded-full px-3 py-1.5 text-xs font-bold text-slate-800 transition hover:scale-[1.03] active:scale-[0.97] dark:text-slate-100"
          >
            {locale === 'en' ? 'தமிழ்' : 'EN'}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle dark or light theme"
            className="liquid-glass-pill flex h-8 w-8 items-center justify-center rounded-full text-slate-700 transition hover:scale-[1.05] active:scale-[0.95] dark:text-slate-200 sm:h-9 sm:w-9"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            title={t.updatedAgo(secondsSinceUpdate)}
            aria-label={t.refresh}
            className="liquid-glass-pill flex h-8 w-8 items-center justify-center rounded-full text-slate-700 transition hover:scale-[1.05] active:scale-[0.95] disabled:opacity-50 dark:text-slate-200 sm:h-9 sm:w-9"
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
