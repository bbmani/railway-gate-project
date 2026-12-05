'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Radio,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type {
  GateReport,
  Locale,
  ReportReasonTag,
  ReportStatus,
} from '@/types/gate';
import { TRANSLATIONS } from '@/lib/i18n/translations';

interface CheckInBarProps {
  gateId: string;
  recentReports: GateReport[];
  locale: Locale;
  onReportSubmitted: () => Promise<void>;
}

const CLOSED_REASONS: ReportReasonTag[] = [
  'train_passing',
  'freight_train',
  'long_queue',
];

function formatMinutesAgo(iso: string, locale: Locale): string {
  const diffMin = Math.max(
    0,
    Math.round((Date.now() - Date.parse(iso)) / 60000)
  );
  if (diffMin === 0) return locale === 'ta' ? 'இப்போது' : 'just now';
  return locale === 'ta' ? `${diffMin} நிமி. முன்` : `${diffMin}m ago`;
}

export function CheckInBar({
  gateId,
  recentReports,
  locale,
  onReportSubmitted,
}: CheckInBarProps) {
  const t = TRANSLATIONS[locale];
  const [useGps, setUseGps] = useState(true);
  const [selectedReason, setSelectedReason] = useState<ReportReasonTag | null>(
    null
  );
  const [submitting, setSubmitting] = useState<ReportStatus | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  async function resolveOptionalCoords(): Promise<
    { lat: number; lng: number } | undefined
  > {
    if (!useGps || typeof navigator === 'undefined' || !navigator.geolocation) {
      return undefined;
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          }),
        () => resolve(undefined),
        { enableHighAccuracy: false, timeout: 3500, maximumAge: 60000 }
      );
    });
  }

  async function handleSubmit(status: ReportStatus) {
    setSubmitting(status);
    setFeedback(null);

    try {
      const coords = await resolveOptionalCoords();
      const reasonTag: ReportReasonTag | undefined =
        status === 'OPEN'
          ? 'just_opened'
          : selectedReason ?? 'train_passing';

      const res = await fetch(`/api/gates/${encodeURIComponent(gateId)}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, reasonTag, coords }),
      });

      const json = await res.json();

      if (res.status === 429) {
        setFeedback({
          type: 'error',
          message: t.reportCooldown(Number(json.retryAfterSeconds ?? 300)),
        });
        return;
      }

      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: json.error ?? 'Could not submit report. Please retry.',
        });
        return;
      }

      setFeedback({ type: 'success', message: t.reportSuccess });
      setSelectedReason(null);
      await onReportSubmitted();
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error while submitting report.',
      });
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
            <Radio className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            {t.checkInTitle}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t.checkInSubtitle}
          </p>
        </div>
      </div>

      {/* Optional quick reason tags for CLOSED */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {CLOSED_REASONS.map((tag) => {
          const active = selectedReason === tag;
          return (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedReason(active ? null : tag)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                active
                  ? 'border-rose-500 bg-rose-50 text-rose-700 dark:border-rose-500/70 dark:bg-rose-500/20 dark:text-rose-200'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300'
              }`}
            >
              {t.reasonTags[tag]}
            </button>
          );
        })}
      </div>

      {/* Two large thumb-friendly check-in buttons */}
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => handleSubmit('CLOSED')}
          disabled={submitting !== null}
          className="flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-3 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-rose-700 active:scale-[0.99] disabled:opacity-60"
        >
          <XCircle className="h-4 w-4" />
          {submitting === 'CLOSED' ? '...' : t.reportClosed}
        </button>

        <button
          type="button"
          onClick={() => handleSubmit('OPEN')}
          disabled={submitting !== null}
          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60"
        >
          <CheckCircle2 className="h-4 w-4" />
          {submitting === 'OPEN' ? '...' : t.reportOpen}
        </button>
      </div>

      <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
        <input
          type="checkbox"
          checked={useGps}
          onChange={(e) => setUseGps(e.target.checked)}
          className="h-3.5 w-3.5 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
        />
        <MapPin className="h-3.5 w-3.5 text-slate-400" />
        <span>{t.useGpsLabel}</span>
      </label>

      {feedback && (
        <div
          className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200'
              : 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Recent active commuter check-ins */}
      <div className="mt-3.5 border-t border-slate-100 pt-3 dark:border-slate-800">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          {t.recentReportsTitle}
        </p>
        {recentReports.length === 0 ? (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t.noRecentReports}
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {recentReports.slice(0, 4).map((rep) => (
              <li
                key={rep.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs dark:bg-slate-800/60"
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      rep.reportedStatus === 'CLOSED'
                        ? 'bg-rose-500'
                        : 'bg-emerald-500'
                    }`}
                  />
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {rep.reportedStatus === 'CLOSED'
                      ? t.reportClosed
                      : t.reportOpen}
                  </span>
                  {rep.reasonTag && (
                    <span className="text-slate-500 dark:text-slate-400">
                      · {t.reasonTags[rep.reasonTag]}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  {rep.nearGate && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-sky-100 px-1.5 py-0.5 font-semibold text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
                      <ShieldCheck className="h-3 w-3" />
                      {t.nearGateBadge}
                    </span>
                  )}
                  <span>{formatMinutesAgo(rep.createdAt, locale)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
