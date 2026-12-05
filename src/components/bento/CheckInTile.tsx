'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Radio,
  XCircle,
} from 'lucide-react';
import type { GateReport, Locale, ReportStatus } from '@/types/gate';
import { TRANSLATIONS } from '@/lib/i18n/translations';

interface CheckInTileProps {
  gateId: string;
  recentReports: GateReport[];
  locale: Locale;
  onReportSubmitted: () => Promise<void>;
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
  onReportSubmitted,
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
      setToast(locale === 'ta' ? 'பதிவானது!' : 'Reported!');
      await onReportSubmitted();
    } catch {
      setToast('Network error');
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <div className="bento-tile flex h-full w-full flex-col justify-between border border-slate-200/80 bg-white/90 p-4 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.05] sm:p-5">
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
                ? locale === 'ta'
                  ? `${recentReports.length} சமீபத்திய தகவல்`
                  : `${recentReports.length} live report${recentReports.length > 1 ? 's' : ''}`
                : locale === 'ta'
                  ? '1-தட்டில் உதவுங்கள்'
                  : 'Quick 1-tap update'}
            </p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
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
        ) : (
          <span className="truncate text-slate-400">
            {locale === 'ta'
              ? 'சரக்கு ரயில் / GPS விருப்பங்களுக்கு ›'
              : 'Freight tags & GPS verify'}
          </span>
        )}
        <button
          type="button"
          onClick={onOpenDetail}
          className="shrink-0 font-semibold text-sky-600 hover:underline dark:text-sky-400"
        >
          {locale === 'ta' ? 'மேலும்' : 'More ›'}
        </button>
      </div>
    </div>
  );
}
