'use client';

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CloudRain,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { CommuteVerdict, FusionResult, Locale } from '@/types/gate';
import { TRANSLATIONS } from '@/lib/i18n/translations';
import { formatIstClock } from '@/lib/engine/time';

interface GateStatusHeroProps {
  fusion: FusionResult;
  verdict: CommuteVerdict;
  locale: Locale;
  secondsSinceUpdate: number;
}

export function GateStatusHero({
  fusion,
  verdict,
  locale,
  secondsSinceUpdate,
}: GateStatusHeroProps) {
  const t = TRANSLATIONS[locale];

  const theme = {
    OPEN: {
      card: 'border-emerald-300 bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-emerald-950/15 dark:border-emerald-500/40 dark:from-emerald-600/95 dark:to-teal-800/95',
      pill: 'bg-white/20 text-white border-white/25',
      dot: 'bg-emerald-200',
      Icon: CheckCircle2,
    },
    CLOSING_SOON: {
      card: 'border-amber-300 bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-amber-950/15 dark:border-amber-500/40 dark:from-amber-600 dark:to-orange-700',
      pill: 'bg-white/20 text-white border-white/25',
      dot: 'bg-amber-200',
      Icon: AlertTriangle,
    },
    CLOSED: {
      card: 'border-rose-300 bg-gradient-to-br from-rose-600 to-red-700 text-white shadow-rose-950/20 dark:border-rose-500/40 dark:from-rose-600/95 dark:to-red-800/95',
      pill: 'bg-white/20 text-white border-white/25',
      dot: 'bg-rose-200',
      Icon: XCircle,
    },
  }[fusion.state];

  const StatusIcon = theme.Icon;
  const sourceBadge =
    locale === 'ta' ? fusion.sourceBadgeTa : fusion.sourceBadgeEn;
  const verdictHeadline =
    locale === 'ta' ? verdict.headlineTa : verdict.headlineEn;
  const verdictDetail = locale === 'ta' ? verdict.detailTa : verdict.detailEn;
  const rainNote = locale === 'ta' ? verdict.rainNoteTa : verdict.rainNoteEn;

  return (
    <section
      className={`relative overflow-hidden rounded-2xl border p-5 shadow-lg transition-colors ${theme.card}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold backdrop-blur-sm ${theme.pill}`}
        >
          <span className={`h-2 w-2 animate-pulse rounded-full ${theme.dot}`} />
          {sourceBadge}
        </span>

        <span className="inline-flex items-center gap-1 text-xs font-medium text-white/85">
          <ShieldCheck className="h-3.5 w-3.5" />
          {t.confidence[fusion.confidence]}
        </span>
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <StatusIcon className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              {t.gateStates[fusion.state]}
            </h2>
          </div>

          {fusion.expectedChangeIso && fusion.minutesUntilChange !== null && (
            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-white/90">
              <Clock className="h-4 w-4 shrink-0" />
              {fusion.state === 'CLOSED'
                ? locale === 'ta'
                  ? `சுமார் ${formatIstClock(fusion.expectedChangeIso)}-க்கு திறக்கலாம் (~${fusion.minutesUntilChange} நிமி.)`
                  : `Est. reopen ~${formatIstClock(fusion.expectedChangeIso)} (in ~${fusion.minutesUntilChange} min)`
                : locale === 'ta'
                  ? `அடுத்த மூடல் ~${formatIstClock(fusion.expectedChangeIso)} (${fusion.minutesUntilChange} நிமிடத்தில்)`
                  : `Next closure ~${formatIstClock(fusion.expectedChangeIso)} (in ~${fusion.minutesUntilChange} min)`}
            </p>
          )}
        </div>
      </div>

      {/* Should I Leave Now? Verdict Panel */}
      <div className="mt-4 rounded-xl bg-black/20 p-3.5 backdrop-blur-sm">
        <p className="text-[11px] font-bold uppercase tracking-wider text-white/75">
          {t.verdictLabel}
        </p>
        <p className="mt-0.5 text-base font-bold leading-snug text-white">
          {verdictHeadline}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-white/90 sm:text-sm">
          {verdictDetail}
        </p>

        {rainNote && (
          <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-white/15 px-2.5 py-2 text-xs font-medium text-white">
            <CloudRain className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{rainNote}</span>
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-end text-[11px] text-white/75">
        {t.updatedAgo(secondsSinceUpdate)}
      </div>
    </section>
  );
}
