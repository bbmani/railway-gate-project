'use client';

import { useState } from 'react';
import { CalendarClock } from 'lucide-react';
import type { Locale, TimelineSegment } from '@/types/gate';
import { pickLocale, TRANSLATIONS } from '@/lib/i18n/translations';
import { formatIstClock } from '@/lib/engine/time';

interface SafeTimelineBarProps {
  segments: TimelineSegment[];
  locale: Locale;
}

function formatDuration(mins: number, locale: Locale): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) {
    return pickLocale(locale, {
      en: `${m}m`,
      ta: `${m} நிமி.`,
      kn: `${m} ನಿಮಿ.`,
      te: `${m} నిమి.`,
    });
  }
  if (m === 0) {
    return pickLocale(locale, {
      en: `${h}h`,
      ta: `${h} மணி`,
      kn: `${h} ಗಂ.`,
      te: `${h} గం.`,
    });
  }
  return pickLocale(locale, {
    en: `${h}h ${m}m`,
    ta: `${h}ம ${m}நி`,
    kn: `${h}ಗಂ ${m}ನಿ`,
    te: `${h}గం ${m}ని`,
  });
}

export function SafeTimelineBar({ segments, locale }: SafeTimelineBarProps) {
  const t = TRANSLATIONS[locale];
  const [selectedIdx, setSelectedIdx] = useState<number | null>(() => {
    const firstClosed = segments.findIndex((s) => s.type === 'CLOSED');
    return firstClosed >= 0 ? firstClosed : 0;
  });

  const totalMinutes = Math.max(
    1,
    segments.reduce((acc, seg) => acc + seg.durationMinutes, 0)
  );

  const selected =
    selectedIdx !== null && segments[selectedIdx]
      ? segments[selectedIdx]
      : null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
            <CalendarClock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            {t.timelineTitle}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t.timelineSubtitle}
          </p>
        </div>
      </div>

      {/* Proportional horizontal bar */}
      <div className="mt-3.5 flex h-9 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
        {segments.map((seg, idx) => {
          const widthPct = Math.max(
            seg.type === 'CLOSED' ? 4 : 3,
            (seg.durationMinutes / totalMinutes) * 100
          );
          const isSelected = selectedIdx === idx;
          return (
            <button
              key={`${seg.startIso}-${idx}`}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              style={{ width: `${widthPct}%` }}
              title={`${seg.type}: ${formatIstClock(seg.startIso)} - ${formatIstClock(seg.endIso)}`}
              className={`h-full transition-all first:rounded-l-lg last:rounded-r-lg ${
                seg.type === 'OPEN'
                  ? 'bg-emerald-500/85 hover:bg-emerald-500 dark:bg-emerald-500/75'
                  : 'bg-rose-500 hover:bg-rose-600 dark:bg-rose-500/90'
              } ${isSelected ? 'ring-2 ring-slate-900 ring-inset dark:ring-white' : ''}`}
            />
          );
        })}
      </div>

      {/* Start / End clock ticks */}
      {segments.length > 0 && (
        <div className="mt-1.5 flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <span>{formatIstClock(segments[0].startIso)}</span>
          <span>
            {formatIstClock(segments[segments.length - 1].endIso)}
          </span>
        </div>
      )}

      {/* Selected segment detail */}
      {selected && (
        <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 font-bold ${
                selected.type === 'OPEN'
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-rose-700 dark:text-rose-300'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  selected.type === 'OPEN' ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              />
              {selected.type === 'OPEN' ? t.openSlot : t.closedSlot} ·{' '}
              {formatDuration(selected.durationMinutes, locale)}
            </span>
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
              {formatIstClock(selected.startIso)} –{' '}
              {formatIstClock(selected.endIso)}
            </span>
          </div>

          {selected.trains.length >= 2 && (
            <div className="mt-2 rounded-lg bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-500/25 dark:bg-amber-400/15 dark:text-amber-200">
              {pickLocale(locale, {
                en: `⚠️ Back-to-back ${selected.trains.length} trains — gate likely stays closed between them`,
                ta: `⚠️ ${selected.trains.length} ரயில்கள் அடுத்தடுத்து — இடையில் கேட் திறக்க வாய்ப்பு குறைவு`,
                kn: `⚠️ ${selected.trains.length} ರೈಲುಗಳು ಒಂದರ ಹಿಂದೆ ಒಂದು — ನಡುವೆ ಗೇಟ್ ತೆರೆಯುವ ಸಾಧ್ಯತೆ ಕಡಿಮೆ`,
                te: `⚠️ ${selected.trains.length} రైళ్లు వరుసగా — మధ్యలో గేట్ తెరిచే అవకాశం తక్కువ`,
              })}
            </div>
          )}

          {selected.trains.length > 0 && (
            <div className="mt-2 space-y-1 border-t border-slate-200/80 pt-2 dark:border-slate-700">
              {selected.trains.map((tr) => (
                <div
                  key={`${tr.trainNumber}-${tr.estimatedCrossingIso}`}
                  className="flex items-center justify-between gap-2 text-[11px]"
                >
                  <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                    <span className="font-mono font-bold text-indigo-600 dark:text-indigo-300">
                      {tr.trainNumber}
                    </span>{' '}
                    {locale === 'ta' ? tr.trainNameTa : tr.trainNameEn}
                  </span>
                  <span className="shrink-0 font-mono text-slate-500 dark:text-slate-400">
                    {formatIstClock(tr.estimatedCrossingIso)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
