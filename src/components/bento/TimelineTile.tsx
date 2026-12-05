'use client';

import { CalendarClock, ChevronRight } from 'lucide-react';
import type { Locale, TimelineSegment } from '@/types/gate';
import { pickLocale, TRANSLATIONS } from '@/lib/i18n/translations';
import { formatIstClock } from '@/lib/engine/time';
import { getActiveRushWindow } from '@/lib/engine/trip-planner';

interface TimelineTileProps {
  segments: TimelineSegment[];
  locale: Locale;
  onOpenDetail: () => void;
}

export function TimelineTile({
  segments,
  locale,
  onOpenDetail,
}: TimelineTileProps) {
  const t = TRANSLATIONS[locale];
  const totalMinutes = Math.max(
    1,
    segments.reduce((acc, s) => acc + s.durationMinutes, 0)
  );
  const closureCount = segments.filter((s) => s.type === 'CLOSED').length;
  const multiTrainBlocks = segments.filter(
    (s) => s.type === 'CLOSED' && s.trains.length >= 2
  ).length;
  const nextClosed = segments.find((s) => s.type === 'CLOSED') ?? null;
  const activeRush =
    segments.length > 0
      ? getActiveRushWindow(new Date(segments[0].startIso))
      : null;

  return (
    <button
      type="button"
      onClick={onOpenDetail}
      className="bento-tile bento-tile-interactive liquid-glass group flex h-full w-full flex-col justify-between overflow-hidden p-4 text-left sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:bg-emerald-400/20 dark:text-emerald-300">
            <CalendarClock className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              {t.timelineTitle}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {closureCount === 0
                ? pickLocale(locale, {
                    en: 'No predicted closures in next 6 hours',
                    ta: 'அடுத்த 6 மணி நேரத்திற்கு மூடல் இல்லை',
                    kn: 'ಮುಂದಿನ 6 ಗಂಟೆಗಳಲ್ಲಿ ಯಾವುದೇ ಮುಚ್ಚುವಿಕೆ ಇಲ್ಲ',
                    te: 'తదుపరి 6 గంటల్లో మూసివేత అంచనా లేదు',
                  })
                : pickLocale(locale, {
                    en: `${closureCount} closure window${closureCount > 1 ? 's' : ''} predicted`,
                    ta: `${closureCount} மூடல் நேரங்கள் கணிக்கப்பட்டுள்ளன`,
                    kn: `${closureCount} ಮುಚ್ಚುವ ಸಮಯ(ಗಳು) ಅಂದಾಜಿಸಲಾಗಿದೆ`,
                    te: `${closureCount} మూసివేత సమయాలు అంచనా వేయబడ్డాయి`,
                  })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {activeRush && (
            <span className="hidden rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold text-indigo-700 ring-1 ring-indigo-500/25 dark:bg-indigo-400/20 dark:text-indigo-200 sm:inline-flex">
              {pickLocale(locale, {
                en: activeRush.labelEn,
                ta: activeRush.labelTa,
                kn: activeRush.labelKn,
                te: activeRush.labelTe,
              })}
            </span>
          )}
          {multiTrainBlocks > 0 && (
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-amber-500/25 dark:bg-amber-400/20 dark:text-amber-300">
              {pickLocale(locale, {
                en: `${multiTrainBlocks} back-to-back`,
                ta: `${multiTrainBlocks} நீண்ட மூடல்`,
                kn: `${multiTrainBlocks} ಒಂದರ ಹಿಂದೆ ಒಂದು`,
                te: `${multiTrainBlocks} వరుస రైళ్లు`,
              })}
            </span>
          )}
          <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
        </div>
      </div>

      {/* Home Assistant style Binary Sensor History Capsule Bar */}
      <div className="my-3">
        <div className="flex h-8 w-full overflow-hidden rounded-full bg-slate-100 p-1 ring-1 ring-slate-200/80 dark:bg-white/[0.06] dark:ring-white/10">
          {segments.map((seg, idx) => {
            const widthPct = Math.max(
              seg.type === 'CLOSED' ? 4 : 3,
              (seg.durationMinutes / totalMinutes) * 100
            );
            return (
              <div
                key={`${seg.startIso}-${idx}`}
                style={{ width: `${widthPct}%` }}
                className={`h-full first:rounded-l-full last:rounded-r-full ${
                  seg.type === 'OPEN'
                    ? 'bg-emerald-500/85 dark:bg-emerald-500/75'
                    : 'bg-rose-500 dark:bg-rose-500/95'
                }`}
              />
            );
          })}
        </div>

        {segments.length > 0 && (
          <div className="mt-1.5 flex items-center justify-between text-[11px] font-semibold tabular-nums text-slate-400">
            <span>{formatIstClock(segments[0].startIso)}</span>
            {nextClosed && (
              <span className="truncate px-2 text-rose-600 dark:text-rose-400">
                {pickLocale(locale, {
                  en: 'Next: ',
                  ta: 'அடுத்த மூடல்: ',
                  kn: 'ಮುಂದಿನದು: ',
                  te: 'తదుపరి: ',
                })}
                {formatIstClock(nextClosed.startIso)} –{' '}
                {formatIstClock(nextClosed.endIso)}
              </span>
            )}
            <span>{formatIstClock(segments[segments.length - 1].endIso)}</span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {t.openSlot}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            {t.closedSlot}
          </span>
        </div>
        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
          {pickLocale(locale, {
            en: 'Plan a trip ›',
            ta: 'நேரத் திட்டம் ›',
            kn: 'ಪ್ರಯಾಣ ಯೋಜಿಸಿ ›',
            te: 'ట్రిప్ ప్లాన్ ›',
          })}
        </span>
      </div>
    </button>
  );
}
