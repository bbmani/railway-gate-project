'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Globe,
  LocateFixed,
  Moon,
  RefreshCw,
  Sun,
  TrainFront,
} from 'lucide-react';
import type { GateConfig, GateDashboardPayload, Locale } from '@/types/gate';
import {
  getGateLandmark,
  getGateName,
  LOCALE_OPTIONS,
  pickLocale,
  TRANSLATIONS,
} from '@/lib/i18n/translations';
import { formatIstClock, haversineMeters } from '@/lib/engine/time';
import { VoiceBriefingButton } from './VoiceBriefingButton';

interface HeaderBarProps {
  gate: GateConfig;
  allGates: GateConfig[];
  onSelectGate: (gateId: string) => void;
  dashboardData: GateDashboardPayload;
  locale: Locale;
  onSelectLocale: (locale: Locale) => void;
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
  onSelectLocale,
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
  const [gateMenuOpen, setGateMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [locatingNearest, setLocatingNearest] = useState(false);
  const gateMenuRef = useRef<HTMLDivElement>(null);
  const langMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = setInterval(() => {
      setClockText(formatIstClock(new Date().toISOString()));
    }, 10000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!gateMenuOpen && !langMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (gateMenuRef.current && !gateMenuRef.current.contains(target)) {
        setGateMenuOpen(false);
      }
      if (langMenuRef.current && !langMenuRef.current.contains(target)) {
        setLangMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [gateMenuOpen, langMenuOpen]);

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
        setGateMenuOpen(false);
      },
      () => {
        setLocatingNearest(false);
      },
      { enableHighAccuracy: false, timeout: 4000, maximumAge: 60000 }
    );
  }

  const activeLocaleOption =
    LOCALE_OPTIONS.find((opt) => opt.code === locale) ?? LOCALE_OPTIONS[0];

  return (
    <header className="relative z-30 w-full shrink-0 px-4 pt-3 pb-2 sm:px-6 sm:pt-4">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        {/* Left: Liquid Glass Multi-Gate Switcher */}
        <div ref={gateMenuRef} className="relative min-w-0">
          <button
            type="button"
            onClick={() => allGates.length > 1 && setGateMenuOpen((o) => !o)}
            className="group flex min-w-0 items-center gap-3 rounded-2xl text-left transition"
            aria-expanded={gateMenuOpen}
            aria-haspopup="listbox"
          >
            <div className="liquid-glass-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-slate-900 dark:text-sky-300">
              <TrainFront className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-white sm:text-lg">
                  {getGateName(gate, locale)}
                </h1>
                <span className="hidden rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-bold tracking-wide text-slate-700 dark:bg-white/10 dark:text-slate-200 sm:inline-flex">
                  {gate.code}
                </span>
                {allGates.length > 1 && (
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform dark:text-slate-400 ${
                      gateMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                )}
              </div>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {getGateLandmark(gate, locale)}
              </p>
            </div>
          </button>

          {gateMenuOpen && allGates.length > 1 && (
            <div
              role="listbox"
              aria-label="Select Hosur Railway Gate"
              className="liquid-glass-sheet absolute top-full left-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl p-2 sm:w-80"
            >
              <div className="mb-1.5 flex items-center justify-between px-2 pt-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {pickLocale(locale, {
                    en: 'Hosur Railway Gates',
                    ta: 'ஓசூர் ரயில்வே கேட்டுகள்',
                    kn: 'ಹೊಸೂರು ರೈಲ್ವೆ ಗೇಟ್‌ಗಳು',
                    te: 'హోసూరు రైల్వే గేట్లు',
                  })}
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
                    : pickLocale(locale, {
                        en: 'Nearest',
                        ta: 'அருகிலுள்ள கேட்',
                        kn: 'ಹತ್ತಿರದ ಗೇಟ್',
                        te: 'సమీప గేట్',
                      })}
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
                        setGateMenuOpen(false);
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
                            {getGateName(g, locale)}
                          </span>
                        </div>
                        <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                          {getGateLandmark(g, locale)}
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

          {/* 4-Language Liquid Glass Selector (EN / தமிழ் / ಕನ್ನಡ / తెలుగు) */}
          <div ref={langMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setLangMenuOpen((o) => !o)}
              aria-expanded={langMenuOpen}
              aria-haspopup="listbox"
              aria-label="Select display language"
              className="liquid-glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold text-slate-800 transition hover:scale-[1.03] active:scale-[0.97] dark:text-slate-100 sm:px-3"
            >
              <Globe className="h-3.5 w-3.5 text-sky-600 dark:text-sky-300" />
              <span>{activeLocaleOption.shortLabel}</span>
              <ChevronDown
                className={`h-3 w-3 text-slate-500 transition-transform dark:text-slate-400 ${
                  langMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {langMenuOpen && (
              <div
                role="listbox"
                aria-label="Choose language"
                className="liquid-glass-sheet absolute top-full right-0 z-50 mt-2 w-40 overflow-hidden rounded-2xl p-1.5"
              >
                {LOCALE_OPTIONS.map((opt) => {
                  const active = opt.code === locale;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        onSelectLocale(opt.code);
                        setLangMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition ${
                        active
                          ? 'bg-sky-500/15 text-sky-800 dark:bg-sky-400/20 dark:text-sky-200'
                          : 'text-slate-700 hover:bg-slate-200/60 dark:text-slate-200 dark:hover:bg-white/10'
                      }`}
                    >
                      <span>{opt.nativeName}</span>
                      {active && (
                        <Check className="h-3.5 w-3.5 text-sky-600 dark:text-sky-300" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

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
