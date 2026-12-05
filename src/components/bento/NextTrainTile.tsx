'use client';

import { useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
  Clock,
  Train,
} from 'lucide-react';
import type { ComputedTrainCrossing, GateConfig, Locale } from '@/types/gate';
import { pickLocale, TRANSLATIONS } from '@/lib/i18n/translations';
import { formatIstClock } from '@/lib/engine/time';
import { TrainTrackRadar } from '../TrainTrackRadar';

interface NextTrainTileProps {
  gate: Pick<GateConfig, 'code' | 'sideOfStation'>;
  nextTrain: ComputedTrainCrossing | null;
  totalTodayCount: number;
  locale: Locale;
  onOpenDetail: () => void;
}

function formatCountdown(targetIso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.parse(targetIso) - nowMs) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function NextTrainTile({
  gate,
  nextTrain,
  totalTodayCount,
  locale,
  onOpenDetail,
}: NextTrainTileProps) {
  const t = TRANSLATIONS[locale];
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <button
      type="button"
      onClick={onOpenDetail}
      className="bento-tile bento-tile-interactive liquid-glass group flex h-full w-full flex-col justify-between overflow-hidden p-4 text-left sm:p-5"
    >
      {/* Top row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/15 text-indigo-600 dark:bg-indigo-400/20 dark:text-indigo-300">
            <Train className="h-4 w-4" />
          </span>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {pickLocale(locale, {
              en: `Next Train at ${gate.code}`,
              ta: `${gate.code} — அடுத்த ரயில்`,
              kn: `${gate.code} — ಮುಂದಿನ ರೈಲು`,
              te: `${gate.code} — తదుపరి రైలు`,
            })}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {nextTrain && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider ${
                nextTrain.isLive
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-200/80 text-slate-600 dark:bg-white/10 dark:text-slate-300'
              }`}
            >
              {nextTrain.isLive ? t.liveBadge : t.scheduleBadge}
            </span>
          )}
          <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
        </div>
      </div>

      {/* Main content */}
      {!nextTrain ? (
        <p className="my-4 text-sm font-medium text-slate-500 dark:text-slate-400">
          {t.noMoreTrains}
        </p>
      ) : (
        <div className="my-2">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-md bg-indigo-500/10 px-1.5 py-0.5 font-mono text-xs font-extrabold text-indigo-700 dark:bg-indigo-400/20 dark:text-indigo-200">
                  {nextTrain.trainNumber}
                </span>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                  {nextTrain.trainType}
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                    nextTrain.direction === 'northbound'
                      ? 'bg-sky-500/10 text-sky-700 dark:text-sky-300'
                      : 'bg-violet-500/10 text-violet-700 dark:text-violet-300'
                  }`}
                >
                  {nextTrain.direction === 'northbound' ? (
                    <>
                      <ArrowUpRight className="h-3 w-3" />
                      {t.towardsBengaluru}
                    </>
                  ) : (
                    <>
                      <ArrowDownRight className="h-3 w-3" />
                      {t.towardsSalem}
                    </>
                  )}
                </span>
              </div>

              <p className="mt-1 truncate text-base font-bold text-slate-900 dark:text-white">
                {locale === 'ta' ? nextTrain.trainNameTa : nextTrain.trainNameEn}
              </p>

              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5 text-rose-500" />
                <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">
                  {formatIstClock(nextTrain.windowStartIso)} –{' '}
                  {formatIstClock(nextTrain.windowEndIso)}
                </span>
              </p>
            </div>

            <div className="shrink-0 text-right">
              <p className="font-mono text-2xl font-extrabold tabular-nums tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                {formatCountdown(nextTrain.estimatedCrossingIso, nowMs)}
              </p>
              <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                {formatIstClock(nextTrain.estimatedCrossingIso)}
              </p>
            </div>
          </div>

          <TrainTrackRadar
            train={nextTrain}
            gate={gate}
            nowMs={nowMs}
            locale={locale}
            compact
          />
        </div>
      )}

      {/* Footer pill */}
      <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] font-medium text-slate-500 dark:border-white/10 dark:text-slate-400">
        <span>
          {nextTrain
            ? nextTrain.delayMinutes > 0
              ? t.delayedBy(nextTrain.delayMinutes)
              : t.onTime
            : 'HSRA'}
        </span>
        <span className="font-semibold text-indigo-600 dark:text-indigo-300">
          {pickLocale(locale, {
            en: `All ${totalTodayCount} trains today ›`,
            ta: `இன்றைய ${totalTodayCount} ரயில்கள் ›`,
            kn: `ಇಂದಿನ ${totalTodayCount} ರೈಲುಗಳು ›`,
            te: `నేటి ${totalTodayCount} రైళ్లు ›`,
          })}
        </span>
      </div>
    </button>
  );
}
