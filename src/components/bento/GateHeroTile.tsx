'use client';

import {
  AlertTriangle,
  Car,
  ChevronRight,
  Clock,
  CloudRain,
  Radio,
  ShieldCheck,
  Train,
} from 'lucide-react';
import type {
  CommuteVerdict,
  FusionResult,
  GateReport,
  Locale,
  TrafficSnapshot,
  WeatherSnapshot,
} from '@/types/gate';
import { TRANSLATIONS } from '@/lib/i18n/translations';
import { formatIstClock } from '@/lib/engine/time';
import { GateBarrierIcon } from '../GateBarrierIcon';

interface GateHeroTileProps {
  fusion: FusionResult;
  verdict: CommuteVerdict;
  locale: Locale;
  secondsSinceUpdate: number;
  onOpenDetail: () => void;
}

export function GateHeroTile({
  fusion,
  verdict,
  locale,
  secondsSinceUpdate,
  onOpenDetail,
}: GateHeroTileProps) {
  const t = TRANSLATIONS[locale];

  const palette = {
    OPEN: {
      surface:
        'liquid-glass-hero bg-gradient-to-br from-emerald-500/82 via-emerald-600/80 to-teal-700/85 text-white dark:from-emerald-500/70 dark:via-emerald-700/75 dark:to-teal-900/80',
      dot: 'bg-emerald-200',
    },
    CLOSING_SOON: {
      surface:
        'liquid-glass-hero bg-gradient-to-br from-amber-500/84 via-orange-500/82 to-orange-600/86 text-white dark:from-amber-500/72 dark:via-orange-600/76 dark:to-orange-800/82',
      dot: 'bg-amber-200',
    },
    CLOSED: {
      surface:
        'liquid-glass-hero bg-gradient-to-br from-rose-500/84 via-rose-600/82 to-red-700/86 text-white dark:from-rose-600/75 dark:via-red-700/78 dark:to-red-900/84',
      dot: 'bg-rose-200',
    },
  }[fusion.state];

  const sourceBadge =
    locale === 'ta' ? fusion.sourceBadgeTa : fusion.sourceBadgeEn;
  const verdictHeadline =
    locale === 'ta' ? verdict.headlineTa : verdict.headlineEn;
  const rainNote = locale === 'ta' ? verdict.rainNoteTa : verdict.rainNoteEn;

  return (
    <button
      type="button"
      onClick={onOpenDetail}
      className={`bento-tile bento-tile-interactive group relative flex h-full w-full flex-col justify-between overflow-hidden p-5 text-left sm:p-6 ${palette.surface}`}
    >
      {/* Subtle Apple-style top specular sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-white/15 to-transparent"
      />

      {/* Row 1: Source Pill + Confidence */}
      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md">
          <span className={`h-2 w-2 animate-pulse rounded-full ${palette.dot}`} />
          <span className="truncate max-w-[210px] sm:max-w-none">{sourceBadge}</span>
        </span>

        <span className="inline-flex items-center gap-1 rounded-full bg-black/15 px-2.5 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-md">
          <ShieldCheck className="h-3.5 w-3.5" />
          {t.confidence[fusion.confidence]}
        </span>
      </div>

      {/* Row 2: Giant Status + Animated Boom Barrier SVG */}
      <div className="relative my-3 flex items-center justify-between gap-4 sm:my-4">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-white/75">
            {t.verdictLabel}
          </p>
          <h2 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-[42px] lg:leading-none">
            {t.gateStates[fusion.state]}
          </h2>

          {fusion.expectedChangeIso && fusion.minutesUntilChange !== null && (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-black/20 px-3 py-1 text-xs font-bold tabular-nums text-white backdrop-blur-sm sm:text-sm">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              {fusion.state === 'CLOSED'
                ? locale === 'ta'
                  ? `திறக்கும் நேரம் ~${formatIstClock(fusion.expectedChangeIso)} (${fusion.minutesUntilChange} நிமி.)`
                  : `Reopens ~${formatIstClock(fusion.expectedChangeIso)} · ${fusion.minutesUntilChange}m`
                : locale === 'ta'
                  ? `அடுத்த மூடல் ~${formatIstClock(fusion.expectedChangeIso)} (${fusion.minutesUntilChange} நிமி.)`
                  : `Next closure ~${formatIstClock(fusion.expectedChangeIso)} · in ${fusion.minutesUntilChange}m`}
            </p>
          )}
        </div>

        <div className="shrink-0 rounded-2xl bg-black/15 p-2.5 backdrop-blur-sm">
          <GateBarrierIcon state={fusion.state} className="h-14 w-18 sm:h-16 sm:w-20" />
        </div>
      </div>

      {/* Row 3: Compact Glass Verdict Bar + Tap Hint */}
      <div className="relative rounded-2xl bg-black/20 p-3.5 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-bold leading-snug text-white sm:text-base">
            {verdictHeadline}
          </p>
          <ChevronRight className="h-4 w-4 shrink-0 text-white/75 transition-transform group-hover:translate-x-0.5" />
        </div>

        {fusion.multiTrainTrap && (
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-amber-300/25 px-2.5 py-1 text-[11px] font-bold text-amber-50 ring-1 ring-amber-200/40 backdrop-blur-sm">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-200" />
            <span>
              {locale === 'ta'
                ? `${fusion.multiTrainTrap.trainCount} ரயில்கள் அடுத்தடுத்து · ~${fusion.multiTrainTrap.durationMinutes} நிமி. நீண்ட மூடல்`
                : `Back-to-back: ${fusion.multiTrainTrap.trainCount} trains · ~${fusion.multiTrainTrap.durationMinutes}m extended block`}
            </span>
          </div>
        )}

        {!fusion.multiTrainTrap && fusion.queueClearance && (
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-amber-300/25 px-2.5 py-1 text-[11px] font-bold text-amber-50 ring-1 ring-amber-200/40 backdrop-blur-sm">
            <Car className="h-3.5 w-3.5 shrink-0 text-amber-200" />
            <span>
              {locale === 'ta'
                ? `வரிசை சீராக ~${fusion.queueClearance.estimatedMinutes} நிமி. ஆகும்`
                : `Clearing post-gate queue (~${fusion.queueClearance.estimatedMinutes}m)`}
            </span>
          </div>
        )}

        {rainNote && (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-white/90">
            <CloudRain className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{rainNote}</span>
          </p>
        )}

        <div className="mt-2 flex items-center justify-between text-[11px] text-white/75">
          <span>{t.updatedAgo(secondsSinceUpdate)}</span>
          <span className="font-semibold text-white/90">
            {locale === 'ta' ? 'விவரங்களுக்கு தட்டவும்' : 'Tap for signal breakdown'}
          </span>
        </div>
      </div>
    </button>
  );
}

interface GateSignalDetailProps {
  fusion: FusionResult;
  verdict: CommuteVerdict;
  traffic: TrafficSnapshot;
  weather: WeatherSnapshot;
  recentReports: GateReport[];
  locale: Locale;
}

/**
 * Rich 4-Signal Fusion breakdown rendered inside the DetailSheet when GateHeroTile is tapped.
 */
export function GateSignalDetail({
  fusion,
  verdict,
  traffic,
  weather,
  recentReports,
  locale,
}: GateSignalDetailProps) {
  const t = TRANSLATIONS[locale];

  const signals = [
    {
      id: 'commuter',
      icon: Radio,
      title: locale === 'ta' ? '1. பயணி தகவல்கள் (கடந்த 15 நிமி.)' : '1. Commuter Reports (Last 15m)',
      active: fusion.primarySource === 'commuter',
      summary:
        recentReports.length > 0
          ? locale === 'ta'
            ? `${recentReports.length} செயலில் உள்ள தகவல்கள் — சமீபத்தியது: ${recentReports[0].reportedStatus}`
            : `${recentReports.length} active check-in(s) — latest: ${recentReports[0].reportedStatus}${recentReports[0].nearGate ? ' (GPS verified near gate)' : ''}`
          : locale === 'ta'
            ? 'கடந்த 15 நிமிடங்களில் பயணி தகவல்கள் இல்லை'
            : 'No commuter check-ins in the last 15 minutes',
    },
    {
      id: 'rail',
      icon: Train,
      title: locale === 'ta' ? '2. ரயில் அட்டவணை / நேரடி நிலவரம் (HSRA)' : '2. Train Crossing Window (HSRA)',
      active: fusion.primarySource === 'live_rail' || fusion.primarySource === 'schedule',
      summary: fusion.activeClosure
        ? `${fusion.activeClosure.trains.map((x) => `${x.trainNumber} ${locale === 'ta' ? x.trainNameTa : x.trainNameEn}`).join(', ')} (${formatIstClock(fusion.activeClosure.startIso)} – ${formatIstClock(fusion.activeClosure.endIso)})`
        : fusion.nextTrain
          ? `${locale === 'ta' ? 'அடுத்த ரயில்' : 'Next train'}: ${fusion.nextTrain.trainNumber} · ${formatIstClock(fusion.nextTrain.estimatedCrossingIso)}`
          : t.noMoreTrains,
    },
    {
      id: 'traffic',
      icon: Car,
      title: locale === 'ta' ? '3. தளி ரோடு போக்குவரத்து வேகம் (TomTom)' : '3. Thally Road Traffic Proxy (TomTom)',
      active: fusion.primarySource === 'traffic_stall',
      summary: `${Math.round(traffic.currentSpeedKmh)} km/h vs ${Math.round(traffic.freeFlowSpeedKmh)} km/h normal (${Math.round(traffic.congestionRatio * 100)}% flow · ${traffic.provider === 'tomtom' ? 'Live' : 'Estimated'})`,
    },
    {
      id: 'weather',
      icon: CloudRain,
      title: locale === 'ta' ? '4. ஓசூர் வானிலை தாக்கம்' : '4. Hosur Weather Modifier',
      active: Boolean(verdict.rainNoteEn),
      summary:
        (locale === 'ta' ? verdict.rainNoteTa : verdict.rainNoteEn) ??
        `${Math.round(weather.temperatureC)}°C · ${weather.humidityPct}% humidity · No rain delay expected`,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-slate-100 p-4 dark:bg-white/[0.06]">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {t.verdictLabel}
        </p>
        <p className="mt-1 text-base font-bold text-slate-900 dark:text-white">
          {locale === 'ta' ? verdict.headlineTa : verdict.headlineEn}
        </p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {locale === 'ta' ? verdict.detailTa : verdict.detailEn}
        </p>
      </div>

      <div className="space-y-2.5">
        {signals.map((sig) => {
          const Icon = sig.icon;
          return (
            <div
              key={sig.id}
              className={`rounded-2xl border p-3.5 ${
                sig.active
                  ? 'border-sky-400/70 bg-sky-50/70 dark:border-sky-500/40 dark:bg-sky-500/10'
                  : 'border-slate-200/80 bg-white dark:border-white/10 dark:bg-white/[0.03]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                  <Icon className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                  {sig.title}
                </span>
                {sig.active && (
                  <span className="rounded-full bg-sky-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    {locale === 'ta' ? 'முதன்மை' : 'ACTIVE DRIVER'}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {sig.summary}
              </p>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        {t.disclaimer}
      </p>
    </div>
  );
}
