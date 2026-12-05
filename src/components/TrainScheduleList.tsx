'use client';

import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, List } from 'lucide-react';
import type { ComputedTrainCrossing, Locale } from '@/types/gate';
import { TRANSLATIONS } from '@/lib/i18n/translations';
import { formatIstClock } from '@/lib/engine/time';

interface TrainScheduleListProps {
  trains: ComputedTrainCrossing[];
  nextTrainNumber: string | null;
  locale: Locale;
}

export function TrainScheduleList({
  trains,
  nextTrainNumber,
  locale,
}: TrainScheduleListProps) {
  const t = TRANSLATIONS[locale];
  const [filter, setFilter] = useState<'all' | 'northbound' | 'southbound'>('all');
  const nowMs = Date.now();

  const filtered = trains.filter((tr) =>
    filter === 'all' ? true : tr.direction === filter
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
          <List className="h-4 w-4 text-slate-600 dark:text-slate-300" />
          {t.scheduleTitle}
        </h3>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800/80">
          {(
            [
              ['all', t.filterAll],
              ['northbound', t.filterNorth],
              ['southbound', t.filterSouth],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-md px-2.5 py-1 font-semibold transition ${
                filter === key
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
        {filtered.map((tr) => {
          const isPast = Date.parse(tr.windowEndIso) < nowMs;
          const isNext =
            !isPast && nextTrainNumber !== null && tr.trainNumber === nextTrainNumber;

          return (
            <div
              key={`${tr.trainNumber}-${tr.estimatedCrossingIso}`}
              className={`flex items-center justify-between gap-3 py-2.5 transition ${
                isPast ? 'opacity-45' : ''
              } ${
                isNext
                  ? '-mx-2 rounded-xl bg-indigo-50/80 px-2 dark:bg-indigo-500/10'
                  : ''
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    {tr.trainNumber}
                  </span>
                  <span className="rounded bg-slate-100 px-1 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {tr.trainType}
                  </span>
                  {tr.direction === 'northbound' ? (
                    <ArrowUpRight className="h-3.5 w-3.5 text-sky-500" />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5 text-violet-500" />
                  )}
                  <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {locale === 'ta' ? tr.trainNameTa : tr.trainNameEn}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {t.closureWindow}:{' '}
                  <span className="font-mono font-medium">
                    {formatIstClock(tr.windowStartIso)} –{' '}
                    {formatIstClock(tr.windowEndIso)}
                  </span>
                  {tr.delayMinutes > 0 && (
                    <span className="ml-1.5 font-semibold text-amber-600 dark:text-amber-400">
                      ({t.delayedBy(tr.delayMinutes)})
                    </span>
                  )}
                </p>
              </div>

              <div className="shrink-0 text-right">
                <p className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                  {formatIstClock(tr.estimatedCrossingIso)}
                </p>
                <p className="text-[10px] text-slate-400">
                  {tr.originCode} → {tr.destinationCode}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
