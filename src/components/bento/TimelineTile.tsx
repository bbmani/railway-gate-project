'use client';

import { CalendarClock, ChevronRight } from 'lucide-react';
import type { Locale, TimelineSegment } from '@/types/gate';
import { TRANSLATIONS } from '@/lib/i18n/translations';
import { formatIstClock } from '@/lib/engine/time';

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
  const nextClosed = segments.find((s) => s.type === 'CLOSED') ?? null;

  return (
    <button
      type="button"
      onClick={onOpenDetail}
      className="bento-tile bento-tile-interactive group flex h-full w-full flex-col justify-between border border-slate-200/80 bg-white/90 p-4 text-left shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.05] sm:p-5"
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
                ? locale === 'ta'
                  ? 'அடுத்த 6 மணி நேரத்திற்கு மூடல் இல்லை'
                  : 'No predicted closures in next 6 hours'
                : locale === 'ta'
                  ? `${closureCount} மூடல் நேரங்கள் கணிக்கப்பட்டுள்ளன`
                  : `${closureCount} closure window${closureCount > 1 ? 's' : ''} predicted`}
            </p>
          </div>
        </div>

        <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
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
                {locale === 'ta' ? 'அடுத்த மூடல்: ' : 'Next: '}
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
          {locale === 'ta' ? 'விவரங்கள் ›' : 'Inspect slots ›'}
        </span>
      </div>
    </button>
  );
}
