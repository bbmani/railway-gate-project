'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  LocateFixed,
  Moon,
  RefreshCw,
  Sun,
  TrainFront,
} from 'lucide-react';
import type { GateConfig, GateDashboardPayload, Locale } from '@/types/gate';
import { TRANSLATIONS } from '@/lib/i18n/translations';
import { formatIstClock, haversineMeters } from '@/lib/engine/time';
import { VoiceBriefingButton } from './VoiceBriefingButton';

interface HeaderBarProps {
  gate: GateConfig;
  allGates: GateConfig[];
  onSelectGate: (gateId: string) => void;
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
  allGates,
  onSelectGate,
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [locatingNearest, setLocatingNearest] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = setInterval(() => {
      setClockText(formatIstClock(new Date().toISOString()));
    }, 10000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  function handleFindNearest() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    setLocatingNearest(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        let best = allGates[0];
        let bestDist = Infinity;
        for (const g of allGates) {
          const d = haversineMeters(
            pos.coords.latitude,
            pos.coords.longitude,
            g.lat,
            g.lng
          );
          if (d < bestDist) {
            bestDist = d;
            best = g;
          }
        }
        if (best) {
          onSelectGate(best.id);
        }
        setLocatingNearest(false);
        setMenuOpen(false);
      },
      () => {
        setLocatingNearest(false);
      },
      { enableHighAccuracy: false, timeout: 4000, maximumAge: 60000 }
    );
  }

  return (
    <header className="relative z-30 w-full shrink-0 px-4 pt-3 pb-2 sm:px-6 sm:pt-4">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        {/* Left: Liquid Glass Multi-Gate Switcher */}
        <div ref={menuRef} className="relative min-w-0">
          <button
            type="button"
            onClick={() => allGates.length > 1 && setMenuOpen((o) => !o)}
            className="group flex min-w-0 items-center gap-3 rounded-2xl text-left transition"
            aria-expanded={menuOpen}
            aria-haspopup="listbox"
          >
            <div className="liquid-glass-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-slate-900 dark:text-sky-300">
              <TrainFront className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-white sm:text-lg">
                  {locale === 'ta' ? gate.nameTa : gate.nameEn}
                </h1>
                <span className="hidden rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-bold tracking-wide text-slate-700 dark:bg-white/10 dark:text-slate-200 sm:inline-flex">
                  {gate.code}
                </span>
                {allGates.length > 1 && (
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform dark:text-slate-400 ${
                      menuOpen ? 'rotate-180' : ''
                    }`}
                  />
                )}
              </div>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {locale === 'ta' ? gate.landmarkTa : gate.landmarkEn}
              </p>
            </div>
          </button>

          {menuOpen && allGates.length > 1 && (
            <div
              role="listbox"
              aria-label="Select Hosur Railway Gate"
              className="liquid-glass-sheet absolute top-full left-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl p-2 sm:w-80"
            >
              <div className="mb-1.5 flex items-center justify-between px-2 pt-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {locale === 'ta'
                    ? 'ஓசூர் ரயில்வே கேட்டுகள்'
                    : 'Hosur Railway Gates'}
                </span>
                <button
                  type="button"
                  onClick={handleFindNearest}
                  disabled={locatingNearest}
                  className="inline-flex items-center gap-1 rounded-full bg-sky-500/12 px-2 py-0.5 text-[10px] font-bold text-sky-700 transition hover:bg-sky-500/20 dark:bg-sky-400/15 dark:text-sky-300"
                >
                  <LocateFixed className="h-3 w-3" />
                  {locatingNearest
                    ? '...'
                    : locale === 'ta'
                      ? 'அருகிலுள்ள கேட்'
                      : 'Nearest'}
                </button>
              </div>

              <div className="space-y-1">
                {allGates.map((g) => {
                  const selected = g.id === gate.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        onSelectGate(g.id);
                        setMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition ${
                        selected
                          ? 'bg-sky-500/15 text-slate-900 ring-1 ring-sky-500/30 dark:bg-sky-400/20 dark:text-white'
                          : 'text-slate-700 hover:bg-slate-200/60 dark:text-slate-200 dark:hover:bg-white/10'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[11px] font-extrabold text-sky-700 dark:text-sky-300">
                            {g.code}
                          </span>
                          <span className="truncate text-xs font-bold">
                            {locale === 'ta' ? g.nameTa : g.nameEn}
                          </span>
                        </div>
                        <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                          {locale === 'ta' ? g.landmarkTa : g.landmarkEn}
                        </p>
                      </div>
                      {selected && (
                        <Check className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-300" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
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
