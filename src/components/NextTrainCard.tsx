'use client';

import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Clock, Train } from 'lucide-react';
import type { ComputedTrainCrossing, GateConfig, Locale } from '@/types/gate';
import { TRANSLATIONS } from '@/lib/i18n/translations';
import { formatIstClock } from '@/lib/engine/time';
import { TrainTrackRadar } from './TrainTrackRadar';

interface NextTrainCardProps {
  gate: Pick<GateConfig, 'code' | 'sideOfStation'>;
  nextTrain: ComputedTrainCrossing | null;
  locale: Locale;
}

function formatCountdown(targetIso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.parse(targetIso) - nowMs) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export function NextTrainCard({ gate, nextTrain, locale }: NextTrainCardProps) {
  const t = TRANSLATIONS[locale];
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
          <Train className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          {t.nextTrainTitle}
        </h3>
        {nextTrain && (
          <span
            className={`rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider ${
              nextTrain.isLive
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {nextTrain.isLive ? t.liveBadge : t.scheduleBadge}
          </span>
        )}
      </div>

      {!nextTrain ? (
        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
          {t.noMoreTrains}
        </p>
      ) : (
        <div className="mt-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-xs font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                  {nextTrain.trainNumber}
                </span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {nextTrain.trainType}
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                    nextTrain.direction === 'northbound'
                      ? 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                      : 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300'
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

              <p className="mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                {locale === 'ta' ? nextTrain.trainNameTa : nextTrain.trainNameEn}
              </p>

              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {nextTrain.originCode} → HSRA → {nextTrain.destinationCode} ·{' '}
                <span
                  className={
                    nextTrain.delayMinutes > 0
                      ? 'font-semibold text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }
                >
                  {nextTrain.delayMinutes > 0
                    ? t.delayedBy(nextTrain.delayMinutes)
                    : t.onTime}
                </span>
              </p>
            </div>

            <div className="shrink-0 rounded-xl bg-slate-900 px-3.5 py-2 text-right text-white dark:bg-slate-800">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {t.estimatedCrossing}
              </p>
              <p className="font-mono text-xl font-extrabold tabular-nums">
                {formatCountdown(nextTrain.estimatedCrossingIso, nowMs)}
              </p>
              <p className="text-xs font-medium text-sky-300">
                {formatIstClock(nextTrain.estimatedCrossingIso)}
              </p>
            </div>
          </div>

          <TrainTrackRadar
            train={nextTrain}
            gate={gate}
            nowMs={nowMs}
            locale={locale}
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/60">
            <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
              <Clock className="h-3.5 w-3.5 text-rose-500" />
              {t.closureWindow}
            </span>
            <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
              {formatIstClock(nextTrain.windowStartIso)} –{' '}
              {formatIstClock(nextTrain.windowEndIso)}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
