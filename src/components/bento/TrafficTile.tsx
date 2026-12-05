'use client';

import { Car, ChevronRight } from 'lucide-react';
import type { Locale, TrafficSnapshot } from '@/types/gate';
import { pickLocale, TRANSLATIONS } from '@/lib/i18n/translations';

interface TrafficTileProps {
  gateCode: string;
  traffic: TrafficSnapshot;
  locale: Locale;
  onOpenDetail: () => void;
}

export function TrafficTile({
  gateCode,
  traffic,
  locale,
  onOpenDetail,
}: TrafficTileProps) {
  const t = TRANSLATIONS[locale];
  const ratio = traffic.congestionRatio;
  const pct = Math.min(100, Math.max(8, Math.round(ratio * 100)));

  const tone =
    traffic.roadClosure || ratio < 0.35
      ? {
          iconBg: 'bg-rose-500/15 text-rose-600 dark:bg-rose-400/20 dark:text-rose-300',
          bar: 'bg-rose-500',
          label: t.trafficStatusHeavy,
          text: 'text-rose-600 dark:text-rose-300',
        }
      : ratio < 0.65
        ? {
            iconBg: 'bg-amber-500/15 text-amber-600 dark:bg-amber-400/20 dark:text-amber-300',
            bar: 'bg-amber-500',
            label: t.trafficStatusModerate,
            text: 'text-amber-600 dark:text-amber-300',
          }
        : {
            iconBg: 'bg-emerald-500/15 text-emerald-600 dark:bg-emerald-400/20 dark:text-emerald-300',
            bar: 'bg-emerald-500',
            label: t.trafficStatusNormal,
            text: 'text-emerald-600 dark:text-emerald-300',
          };

  return (
    <button
      type="button"
      onClick={onOpenDetail}
      className="bento-tile bento-tile-interactive liquid-glass group flex h-full w-full flex-col justify-between overflow-hidden p-4 text-left sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-full ${tone.iconBg}`}
        >
          <Car className="h-4 w-4" />
        </span>
        <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
      </div>

      <div className="my-2.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {pickLocale(locale, {
            en: `${gateCode} Traffic`,
            ta: `${gateCode} போக்குவரத்து`,
            kn: `${gateCode} ಟ್ರಾಫಿಕ್`,
            te: `${gateCode} ట్రాఫిక్`,
          })}
        </p>
        <div className="mt-0.5 flex items-baseline gap-1">
          <span className="font-mono text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white sm:text-3xl">
            {Math.round(traffic.currentSpeedKmh)}
          </span>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            km/h
          </span>
        </div>
        <p className={`mt-0.5 truncate text-xs font-bold ${tone.text}`}>
          {tone.label}
        </p>
      </div>

      <div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
          <div
            className={`h-full rounded-full transition-all ${tone.bar}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
          <span>
            {t.trafficFreeFlowLabel}: {Math.round(traffic.freeFlowSpeedKmh)}
          </span>
          <span className="font-semibold text-sky-600 dark:text-sky-400">
            {pickLocale(locale, {
              en: 'Map',
              ta: 'வரைபடம்',
              kn: 'ನಕ್ಷೆ',
              te: 'మ్యాప్',
            })}
          </span>
        </p>
      </div>
    </button>
  );
}
