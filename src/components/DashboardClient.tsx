'use client';

import { useCallback, useEffect, useState } from 'react';
import type { GateDashboardPayload, Locale } from '@/types/gate';
import { TRANSLATIONS } from '@/lib/i18n/translations';
import { HeaderBar } from './HeaderBar';
import { GateStatusHero } from './GateStatusHero';
import { CheckInBar } from './CheckInBar';
import { NextTrainCard } from './NextTrainCard';
import { SafeTimelineBar } from './SafeTimelineBar';
import { TrafficMapCard } from './TrafficMapCard';
import { WeatherCard } from './WeatherCard';
import { TrainScheduleList } from './TrainScheduleList';

interface DashboardClientProps {
  initialPayload: GateDashboardPayload;
}

const AUTO_REFRESH_MS = 60 * 1000;

export function DashboardClient({ initialPayload }: DashboardClientProps) {
  const [data, setData] = useState<GateDashboardPayload>(initialPayload);
  const [locale, setLocale] = useState<Locale>('en');
  const [isDark, setIsDark] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [secondsSinceUpdate, setSecondsSinceUpdate] = useState(0);

  // Hydrate saved locale & theme preferences on mount
  useEffect(() => {
    try {
      const savedLocale = localStorage.getItem('hosur-gate-locale');
      if (savedLocale === 'en' || savedLocale === 'ta') {
        setLocale(savedLocale);
      }

      const savedTheme = localStorage.getItem('hosur-gate-theme');
      const prefersDark = window.matchMedia(
        '(prefers-color-scheme: dark)'
      ).matches;
      const dark = savedTheme ? savedTheme === 'dark' : prefersDark;
      setIsDark(dark);
      document.documentElement.classList.toggle('dark', dark);
    } catch {
      // Ignore storage errors in private browsing
    }
  }, []);

  const handleToggleLocale = useCallback(() => {
    setLocale((prev) => {
      const next: Locale = prev === 'en' ? 'ta' : 'en';
      try {
        localStorage.setItem('hosur-gate-locale', next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem('hosur-gate-theme', next ? 'dark' : 'light');
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const fetchLatest = useCallback(
    async (bypassCdn = false) => {
      setIsRefreshing(true);
      try {
        const query = bypassCdn ? '?fresh=1' : '';
        const res = await fetch(
          `/api/gates/${encodeURIComponent(data.gate.id)}/status${query}`,
          { cache: 'no-store' }
        );
        if (res.ok) {
          const next: GateDashboardPayload = await res.json();
          setData(next);
          setSecondsSinceUpdate(0);
        }
      } finally {
        setIsRefreshing(false);
      }
    },
    [data.gate.id]
  );

  // Auto-refresh every 60s
  useEffect(() => {
    const id = setInterval(() => {
      void fetchLatest(false);
    }, AUTO_REFRESH_MS);
    return () => clearInterval(id);
  }, [fetchLatest]);

  // Tick "Updated Xs ago" counter every 5s
  useEffect(() => {
    const id = setInterval(() => {
      const diff = Math.max(
        0,
        Math.floor((Date.now() - Date.parse(data.updatedAt)) / 1000)
      );
      setSecondsSinceUpdate(diff);
    }, 5000);
    return () => clearInterval(id);
  }, [data.updatedAt]);

  const t = TRANSLATIONS[locale];

  return (
    <div className="min-h-screen bg-slate-50 pb-12 dark:bg-[#090d16]">
      <HeaderBar
        gate={data.gate}
        locale={locale}
        onToggleLocale={handleToggleLocale}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        secondsSinceUpdate={secondsSinceUpdate}
        isRefreshing={isRefreshing}
        onRefresh={() => void fetchLatest(true)}
      />

      <main className="mx-auto max-w-3xl space-y-4 px-4 pt-4">
        <GateStatusHero
          fusion={data.fusion}
          verdict={data.verdict}
          locale={locale}
          secondsSinceUpdate={secondsSinceUpdate}
        />

        <CheckInBar
          gateId={data.gate.id}
          recentReports={data.recentReports}
          locale={locale}
          onReportSubmitted={() => fetchLatest(true)}
        />

        <NextTrainCard nextTrain={data.fusion.nextTrain} locale={locale} />

        <SafeTimelineBar segments={data.timeline6h} locale={locale} />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TrafficMapCard
            gate={data.gate}
            gateState={data.fusion.state}
            traffic={data.traffic}
            locale={locale}
            isDark={isDark}
          />
          <WeatherCard weather={data.weather} locale={locale} />
        </div>

        <TrainScheduleList
          trains={data.todayTrains}
          nextTrainNumber={data.fusion.nextTrain?.trainNumber ?? null}
          locale={locale}
        />

        <footer className="px-2 pt-2 text-center text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
          {t.disclaimer}
        </footer>
      </main>
    </div>
  );
}
