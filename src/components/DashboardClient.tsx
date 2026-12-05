'use client';

import { useCallback, useEffect, useState } from 'react';
import type { GateDashboardPayload, Locale, TrainSchedule } from '@/types/gate';
import hsraScheduleJson from '@/data/hsra-schedule.json';
import {
  buildTimeline,
  computeTrainCrossings,
  mergeClosureWindows,
} from '@/lib/engine/crossing-windows';
import { fuseGateSignals } from '@/lib/engine/gate-fusion';
import { generateCommuteVerdict } from '@/lib/engine/verdict';
import {
  isSupportedLocale,
  pickLocale,
  TRANSLATIONS,
} from '@/lib/i18n/translations';
import { HeaderBar } from './HeaderBar';
import { DetailSheet } from './DetailSheet';
import { AnimatedBackground } from './AnimatedBackground';
import { PwaStatusBanner } from './PwaStatusBanner';
import { GateHeroTile, GateSignalDetail } from './bento/GateHeroTile';
import { NextTrainTile } from './bento/NextTrainTile';
import { TrafficTile } from './bento/TrafficTile';
import { WeatherTile } from './bento/WeatherTile';
import { CheckInTile } from './bento/CheckInTile';
import { TimelineTile } from './bento/TimelineTile';
import { CheckInBar } from './CheckInBar';
import { NextTrainCard } from './NextTrainCard';
import { SafeTimelineBar } from './SafeTimelineBar';
import { TrafficMapCard } from './TrafficMapCard';
import { WeatherCard } from './WeatherCard';
import { TrainScheduleList } from './TrainScheduleList';
import { CommuteAdvisorCard } from './CommuteAdvisorCard';
import { TripPlannerCard } from './TripPlannerCard';
import { useGatePresence } from '@/lib/hooks/useGatePresence';
import { useCommuterImpact } from '@/lib/hooks/useCommuterImpact';

interface DashboardClientProps {
  initialPayload: GateDashboardPayload;
}

type ActiveSheet =
  | 'gate'
  | 'trains'
  | 'traffic'
  | 'weather'
  | 'checkin'
  | 'timeline'
  | null;

const AUTO_REFRESH_MS = 60 * 1000;
const BUNDLED_SCHEDULES = hsraScheduleJson as TrainSchedule[];

export function DashboardClient({ initialPayload }: DashboardClientProps) {
  const [data, setData] = useState<GateDashboardPayload>(initialPayload);
  const [locale, setLocale] = useState<Locale>('en');
  const [isDark, setIsDark] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [secondsSinceUpdate, setSecondsSinceUpdate] = useState(0);
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const onlineCount = useGatePresence(data.gate.id);
  const { reportCount, recordContribution } = useCommuterImpact();

  const computeOfflineFallback = useCallback(
    (basePayload: GateDashboardPayload, targetGateId?: string): GateDashboardPayload => {
      const now = new Date();
      const gate =
        basePayload.allGates.find((g) => g.id === (targetGateId ?? basePayload.gate.id)) ??
        basePayload.gate;
      const { allCrossings, todayCrossings } = computeTrainCrossings(
        gate,
        BUNDLED_SCHEDULES,
        {},
        now
      );
      const mergedWindows = mergeClosureWindows(allCrossings);
      const timeline6h = buildTimeline(mergedWindows, now, 6);
      const fusion = fuseGateSignals({
        mergedWindows,
        allCrossings,
        reports: [],
        traffic: null,
        now,
      });
      const verdict = generateCommuteVerdict({
        fusion,
        traffic: null,
        weather: basePayload.weather,
      });
      return {
        ...basePayload,
        gate,
        fusion,
        verdict,
        timeline6h,
        todayTrains: todayCrossings,
        recentReports: [],
        updatedAt: now.toISOString(),
      };
    },
    []
  );

  // Hydrate saved locale & theme preferences on mount
  useEffect(() => {
    try {
      const savedLocale = localStorage.getItem('hosur-gate-locale');
      if (isSupportedLocale(savedLocale)) {
        setLocale(savedLocale);
        document.documentElement.lang = savedLocale;
      }

      const savedTheme = localStorage.getItem('hosur-gate-theme');
      const prefersDark = window.matchMedia(
        '(prefers-color-scheme: dark)'
      ).matches;
      const dark = savedTheme ? savedTheme === 'dark' : prefersDark;
      setIsDark(dark);
      document.documentElement.classList.toggle('dark', dark);

      // Handle PWA manifest shortcut deep links (?action=checkin or ?action=trains)
      const params = new URLSearchParams(window.location.search);
      const action = params.get('action');
      if (action === 'checkin' || action === 'trains' || action === 'timeline') {
        setActiveSheet(action);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleSelectLocale = useCallback((next: Locale) => {
    setLocale(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem('hosur-gate-locale', next);
    } catch {
      // ignore
    }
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
    async (bypassCdn = false, targetGateId?: string) => {
      const gateIdToFetch = targetGateId ?? data.gate.id;
      setIsRefreshing(true);
      try {
        const query = bypassCdn ? '?fresh=1' : '';
        const res = await fetch(
          `/api/gates/${encodeURIComponent(gateIdToFetch)}/status${query}`,
          { cache: 'no-store' }
        );
        if (res.ok) {
          const next: GateDashboardPayload = await res.json();
          setData(next);
          setSecondsSinceUpdate(0);
          return;
        }
        if (isOffline) {
          setData((prev) => computeOfflineFallback(prev, gateIdToFetch));
          setSecondsSinceUpdate(0);
        }
      } catch {
        // Offline or poor-signal fallback: recompute live timetable countdown locally
        setData((prev) => computeOfflineFallback(prev, gateIdToFetch));
        setSecondsSinceUpdate(0);
      } finally {
        setIsRefreshing(false);
      }
    },
    [data.gate.id, isOffline, computeOfflineFallback]
  );

  const handleSelectGate = useCallback(
    (gateId: string) => {
      try {
        localStorage.setItem('hosur-gate-selected', gateId);
      } catch {
        // Ignore storage errors
      }
      if (gateId !== data.gate.id) {
        void fetchLatest(true, gateId);
      }
    },
    [data.gate.id, fetchLatest]
  );

  // Restore user's previously chosen gate on mount if different from default
  useEffect(() => {
    try {
      const savedGateId = localStorage.getItem('hosur-gate-selected');
      if (
        savedGateId &&
        savedGateId !== initialPayload.gate.id &&
        initialPayload.allGates.some((g) => g.id === savedGateId)
      ) {
        void fetchLatest(false, savedGateId);
      }
    } catch {
      // Ignore storage errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const sheetMeta: Record<
    Exclude<ActiveSheet, null>,
    { title: string; subtitle: string }
  > = {
    gate: {
      title: `${data.gate.code} · ${t.gateStates[data.fusion.state]}`,
      subtitle: pickLocale(locale, {
        en: '4-Signal Gate Status Breakdown',
        ta: '4-சிக்னல் பகுப்பாய்வு விவரங்கள்',
        kn: '4-ಸಿಗ್ನಲ್ ಗೇಟ್ ಸ್ಥಿತಿ ವಿವರಗಳು',
        te: '4-సిగ్నల్ గేట్ స్థితి వివరాలు',
      }),
    },
    trains: {
      title: t.scheduleTitle,
      subtitle: pickLocale(locale, {
        en: `Estimated ${data.gate.code} crossing & closure windows`,
        ta: 'ஓசூர் (HSRA) வழியாக செல்லும் அனைத்து ரயில்களும்',
        kn: `${data.gate.code} ಅಂದಾಜು ರೈಲು ದಾಟುವ ಮತ್ತು ಮುಚ್ಚುವ ಸಮಯಗಳು`,
        te: `${data.gate.code} అంచనా రైలు క్రాసింగ్ & మూసివేత సమయాలు`,
      }),
    },
    traffic: {
      title: t.trafficTitle,
      subtitle: pickLocale(locale, {
        en: 'Interactive Leaflet + TomTom Live Traffic Flow',
        ta: 'நேரடி TomTom போக்குவரத்து வரைபடம்',
        kn: 'ನೇರ TomTom ಟ್ರಾಫಿಕ್ ನಕ್ಷೆ',
        te: 'లైవ్ TomTom ట్రాఫిక్ మ్యాప్',
      }),
    },
    weather: {
      title: t.weatherTitle,
      subtitle: pickLocale(locale, {
        en: 'Current Hosur conditions & 6-hour rain forecast',
        ta: 'தற்போதைய வானிலை மற்றும் அடுத்த 6 மணி மழை கணிப்பு',
        kn: 'ಪ್ರಸ್ತುತ ಹೊಸೂರು ಹವಾಮಾನ ಮತ್ತು 6 ಗಂಟೆಗಳ ಮಳೆ ಮುನ್ಸೂಚನೆ',
        te: 'ప్రస్తుత హోసూరు వాతావరణం & 6 గంటల వర్ష సూచన',
      }),
    },
    checkin: {
      title: t.checkInTitle,
      subtitle: t.checkInSubtitle,
    },
    timeline: {
      title: t.timelineTitle,
      subtitle: t.timelineSubtitle,
    },
  };

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-hidden text-slate-900 dark:text-slate-100 lg:h-dvh lg:overflow-hidden">
      {/* Animated state-reactive liquid aurora backdrop */}
      <AnimatedBackground state={data.fusion.state} />

      <div className="relative z-10 flex flex-1 flex-col lg:min-h-0">
        <HeaderBar
          gate={data.gate}
          allGates={data.allGates}
          onSelectGate={handleSelectGate}
          dashboardData={data}
          locale={locale}
          onSelectLocale={handleSelectLocale}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          secondsSinceUpdate={secondsSinceUpdate}
          isRefreshing={isRefreshing}
          onRefresh={() => void fetchLatest(true)}
        />

        <PwaStatusBanner
          locale={locale}
          onOnlineStatusChange={setIsOffline}
        />

        {/* Single-Viewport Liquid Glass Bento Grid */}
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-1 pb-2 sm:px-6 sm:pb-3 lg:min-h-0">
          <div className="grid flex-1 grid-cols-2 gap-3 sm:gap-4 lg:min-h-0 lg:grid-cols-12 lg:grid-rows-[minmax(0,1.1fr)_minmax(0,0.95fr)_minmax(0,0.85fr)]">
            {/* Tile 1: Flagship Gate Status & Verdict Hero */}
            <div className="col-span-2 lg:col-span-6 lg:row-span-2">
              <GateHeroTile
                fusion={data.fusion}
                verdict={data.verdict}
                locale={locale}
                secondsSinceUpdate={secondsSinceUpdate}
                onOpenDetail={() => setActiveSheet('gate')}
              />
            </div>

            {/* Tile 2: Next Train Countdown */}
            <div className="col-span-2 lg:col-span-6 lg:row-span-1">
              <NextTrainTile
                gate={data.gate}
                nextTrain={data.fusion.nextTrain}
                totalTodayCount={data.todayTrains.length}
                locale={locale}
                onOpenDetail={() => setActiveSheet('trains')}
              />
            </div>

            {/* Tile 3: Live Corridor Traffic Squircle */}
            <div className="col-span-1 lg:col-span-3 lg:row-span-1">
              <TrafficTile
                gateCode={data.gate.code}
                traffic={data.traffic}
                locale={locale}
                onOpenDetail={() => setActiveSheet('traffic')}
              />
            </div>

            {/* Tile 4: Hosur Climate / Weather Squircle */}
            <div className="col-span-1 lg:col-span-3 lg:row-span-1">
              <WeatherTile
                weather={data.weather}
                locale={locale}
                onOpenDetail={() => setActiveSheet('weather')}
              />
            </div>

            {/* Tile 5: Quick Commuter Check-in Scene Tile */}
            <div className="col-span-2 lg:col-span-4 lg:row-span-1">
              <CheckInTile
                gateId={data.gate.id}
                recentReports={data.recentReports}
                locale={locale}
                onlineCount={onlineCount}
                contributionCount={reportCount}
                onReportSubmitted={() => fetchLatest(true)}
                onContributionRecorded={recordContribution}
                onOpenDetail={() => setActiveSheet('checkin')}
              />
            </div>

            {/* Tile 6: 6-Hour Safe Crossing Timeline Bar */}
            <div className="col-span-2 lg:col-span-8 lg:row-span-1">
              <TimelineTile
                segments={data.timeline6h}
                locale={locale}
                onOpenDetail={() => setActiveSheet('timeline')}
              />
            </div>
          </div>
        </main>

        <footer className="relative z-10 shrink-0 px-4 py-2 text-center sm:px-6">
          <p className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-medium tracking-wide text-slate-600 liquid-glass-pill dark:text-slate-300">
            <span>Developed with ❤️ by Balaji</span>
          </p>
        </footer>
      </div>

      {/* Tap-to-Expand Apple HomeView Detail Sheet */}
      <DetailSheet
        open={activeSheet !== null}
        onClose={() => setActiveSheet(null)}
        title={activeSheet ? sheetMeta[activeSheet].title : ''}
        subtitle={activeSheet ? sheetMeta[activeSheet].subtitle : undefined}
      >
        {activeSheet === 'gate' && (
          <div className="space-y-4">
            <CommuteAdvisorCard
              gate={data.gate}
              fusion={data.fusion}
              traffic={data.traffic}
              locale={locale}
            />
            <GateSignalDetail
              fusion={data.fusion}
              verdict={data.verdict}
              traffic={data.traffic}
              weather={data.weather}
              recentReports={data.recentReports}
              locale={locale}
            />
          </div>
        )}

        {activeSheet === 'trains' && (
          <div className="space-y-4">
            <NextTrainCard
              gate={data.gate}
              nextTrain={data.fusion.nextTrain}
              locale={locale}
            />
            <TrainScheduleList
              trains={data.todayTrains}
              nextTrainNumber={data.fusion.nextTrain?.trainNumber ?? null}
              locale={locale}
            />
          </div>
        )}

        {activeSheet === 'traffic' && (
          <div className="space-y-4">
            <TrafficMapCard
              gate={data.gate}
              gateState={data.fusion.state}
              traffic={data.traffic}
              locale={locale}
              isDark={isDark}
            />
            <CommuteAdvisorCard
              gate={data.gate}
              fusion={data.fusion}
              traffic={data.traffic}
              locale={locale}
            />
          </div>
        )}

        {activeSheet === 'weather' && (
          <WeatherCard weather={data.weather} locale={locale} />
        )}

        {activeSheet === 'checkin' && (
          <CheckInBar
            gateId={data.gate.id}
            recentReports={data.recentReports}
            locale={locale}
            onlineCount={onlineCount}
            contributionCount={reportCount}
            onReportSubmitted={() => fetchLatest(true)}
            onContributionRecorded={recordContribution}
          />
        )}

        {activeSheet === 'timeline' && (
          <div className="space-y-4">
            <SafeTimelineBar segments={data.timeline6h} locale={locale} />
            <TripPlannerCard gate={data.gate} locale={locale} />
          </div>
        )}
      </DetailSheet>
    </div>
  );
}
