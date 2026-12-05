'use client';

import dynamic from 'next/dynamic';
import { Car, ExternalLink, Gauge } from 'lucide-react';
import type { GateConfig, GateState, Locale, TrafficSnapshot } from '@/types/gate';
import { TRANSLATIONS } from '@/lib/i18n/translations';

const TrafficMapInner = dynamic(() => import('./TrafficMapInner'), {
  ssr: false,
  loading: () => (
    <div className="flex h-60 w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400 sm:h-64">
      Loading live traffic map...
    </div>
  ),
});

interface TrafficMapCardProps {
  gate: GateConfig;
  gateState: GateState;
  traffic: TrafficSnapshot;
  locale: Locale;
  isDark: boolean;
}

export function TrafficMapCard({
  gate,
  gateState,
  traffic,
  locale,
  isDark,
}: TrafficMapCardProps) {
  const t = TRANSLATIONS[locale];

  const ratio = traffic.congestionRatio;
  const statusBadge =
    traffic.roadClosure || ratio < 0.35
      ? {
          label: t.trafficStatusHeavy,
          cls: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300',
        }
      : ratio < 0.65
        ? {
            label: t.trafficStatusModerate,
            cls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
          }
        : {
            label: t.trafficStatusNormal,
            cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
          };

  const googleMapsUrl = `https://www.google.com/maps/@${gate.lat},${gate.lng},16z/data=!5m1!1e1`;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
          <Car className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          {t.trafficTitle}
        </h3>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusBadge.cls}`}
        >
          {statusBadge.label}
        </span>
      </div>

      {/* Live speed metrics */}
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <div className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
          <p className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
            <Gauge className="h-3.5 w-3.5" />
            {t.trafficSpeedLabel}
          </p>
          <p className="mt-0.5 font-mono text-lg font-extrabold text-slate-900 dark:text-white">
            {Math.round(traffic.currentSpeedKmh)}{' '}
            <span className="text-xs font-medium text-slate-500">km/h</span>
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {t.trafficFreeFlowLabel}
          </p>
          <p className="mt-0.5 font-mono text-lg font-extrabold text-slate-700 dark:text-slate-200">
            {Math.round(traffic.freeFlowSpeedKmh)}{' '}
            <span className="text-xs font-medium text-slate-500">km/h</span>
          </p>
        </div>
      </div>

      {/* Interactive Leaflet + TomTom Traffic Map */}
      <div className="mt-3">
        <TrafficMapInner gate={gate} gateState={gateState} isDark={isDark} />
      </div>

      <div className="mt-2.5 flex items-center justify-between text-xs">
        <span className="text-[11px] text-slate-400">
          {traffic.provider === 'tomtom'
            ? 'Live TomTom Traffic Flow'
            : 'Estimated traffic flow'}
        </span>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
        >
          {t.openInGoogleMaps}
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </section>
  );
}
