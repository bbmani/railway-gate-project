'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Radio,
  Users,
  XCircle,
} from 'lucide-react';
import type { GateReport, Locale, ReportStatus } from '@/types/gate';
import { pickLocale, TRANSLATIONS } from '@/lib/i18n/translations';

interface CheckInTileProps {
  gateId: string;
  recentReports: GateReport[];
  locale: Locale;
  onlineCount?: number | null;
  contributionCount?: number;
  onReportSubmitted: () => Promise<void>;
  onContributionRecorded?: () => void;
  onOpenDetail: () => void;
}

/**
 * Apple Home "Quick Scene" style tile:
 * - Instant 1-tap Gate Closed / Gate Open buttons right on the dashboard
 * - Tap header/footer to open full Commuter Check-in & Live Reports sheet (with freight tags + GPS toggle)
 */
export function CheckInTile({
  gateId,
  recentReports,
  locale,
  onlineCount = null,
  contributionCount = 0,
  onReportSubmitted,
  onContributionRecorded,
  onOpenDetail,
}: CheckInTileProps) {
  const t = TRANSLATIONS[locale];
  const [submitting, setSubmitting] = useState<ReportStatus | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  async function quickSubmit(status: ReportStatus) {
    setSubmitting(status);
    setToast(null);
    try {
      const res = await fetch(
        `/api/gates/${encodeURIComponent(gateId)}/report`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status,
            reasonTag: status === 'OPEN' ? 'just_opened' : 'train_passing',
          }),
        }
      );
      const json = await res.json();
      if (res.status === 429) {
        setToast(t.reportCooldown(Number(json.retryAfterSeconds ?? 300)));
        return;
      }
      if (!res.ok) {
        setToast(json.error ?? 'Error');
        return;
      }
      setToast(
        pickLocale(locale, {
          en: 'Reported!',
          ta: 'பதிவானது!',
          kn: 'ವರದಿಯಾಗಿದೆ!',
          te: 'రిపోర్ట్ అయింది!',
        })
      );
      onContributionRecorded?.();
      await onReportSubmitted();
    } catch {
      setToast('Network error');
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <div className="bento-tile liquid-glass flex h-full w-full flex-col justify-between overflow-hidden p-4 sm:p-5">
      <button
        type="button"
        onClick={onOpenDetail}
        className="group flex w-full items-center justify-between gap-2 text-left"
      >
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500/15 text-sky-600 dark:bg-sky-400/20 dark:text-sky-300">
            <Radio className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              {t.checkInTitle}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {recentReports.length > 0
                ? pickLocale(locale, {
                    en: `${recentReports.length} live report${recentReports.length > 1 ? 's' : ''}`,
                    ta: `${recentReports.length} சமீபத்திய தகவல்`,
                    kn: `${recentReports.length} ನೇರ ವರದಿ(ಗಳು)`,
                    te: `${recentReports.length} లైవ్ రిపోర్ట్(లు)`,
                  })
                : pickLocale(locale, {
                    en: 'Quick 1-tap update',
                    ta: '1-தட்டில் உதவுங்கள்',
                    kn: '1-ಟ್ಯಾಪ್ ನಲ್ಲಿ ಸಹಾಯ ಮಾಡಿ',
                    te: '1-ట్యాప్‌తో అప్‌డేట్ చేయండి',
                  })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {onlineCount !== null && onlineCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300">
              <Users className="h-3 w-3" />
              {onlineCount}
            </span>
          )}
          <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
        </div>
      </button>

      {/* Instant-tap Apple Home Scene Buttons */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => void quickSubmit('CLOSED')}
          disabled={submitting !== null}
          className="flex items-center justify-center gap-1.5 rounded-2xl bg-rose-500/12 px-3 py-3 text-xs font-bold text-rose-700 ring-1 ring-rose-500/20 transition hover:bg-rose-600 hover:text-white active:scale-[0.97] disabled:opacity-50 dark:bg-rose-500/20 dark:text-rose-200 dark:hover:bg-rose-600"
        >
          <XCircle className="h-4 w-4 shrink-0" />
          <span className="truncate">
            {submitting === 'CLOSED' ? '...' : t.reportClosed}
          </span>
        </button>

        <button
          type="button"
          onClick={() => void quickSubmit('OPEN')}
          disabled={submitting !== null}
          className="flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-500/12 px-3 py-3 text-xs font-bold text-emerald-700 ring-1 ring-emerald-500/20 transition hover:bg-emerald-600 hover:text-white active:scale-[0.97] disabled:opacity-50 dark:bg-emerald-500/20 dark:text-emerald-200 dark:hover:bg-emerald-600"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span className="truncate">
            {submitting === 'OPEN' ? '...' : t.reportOpen}
          </span>
        </button>
      </div>

      <div className="mt-2.5 flex items-center justify-between text-[11px]">
        {toast ? (
          <span className="truncate font-semibold text-sky-600 dark:text-sky-300">
            {toast}
          </span>
        ) : contributionCount > 0 ? (
          <span className="truncate font-semibold text-emerald-700 dark:text-emerald-300">
            {pickLocale(locale, {
              en: `You shared ${contributionCount} live update${contributionCount > 1 ? 's' : ''}`,
              ta: `நீங்கள் ${contributionCount} முறை உதவியுள்ளீர்கள்`,
              kn: `ನೀವು ${contributionCount} ಬಾರಿ ಸಹಾಯ ಮಾಡಿದ್ದೀರಿ`,
              te: `మీరు ${contributionCount} సార్లు అప్‌డేట్ చేశారు`,
            })}
          </span>
        ) : (
          <span className="truncate text-slate-400">
            {pickLocale(locale, {
              en: 'Freight tags & GPS verify',
              ta: 'சரக்கு ரயில் & GPS உறுதிப்பாடு',
              kn: 'ಗೂಡ್ಸ್ ಟ್ಯಾಗ್ & GPS ದೃಢೀಕರಣ',
              te: 'గూడ్స్ ట్యాగ్ & GPS నిర్ధారణ',
            })}
          </span>
        )}
        <button
          type="button"
          onClick={onOpenDetail}
          className="shrink-0 font-semibold text-sky-600 hover:underline dark:text-sky-400"
        >
          {pickLocale(locale, {
            en: 'More ›',
            ta: 'மேலும் ›',
            kn: 'ಇನ್ನಷ್ಟು ›',
            te: 'మరిన్ని ›',
          })}
        </button>
      </div>
    </div>
  );
}
