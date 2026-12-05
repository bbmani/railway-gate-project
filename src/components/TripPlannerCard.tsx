'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, CalendarCheck2, Clock, Sparkles } from 'lucide-react';
import hsraScheduleJson from '@/data/hsra-schedule.json';
import type { GateConfig, Locale, TrainSchedule } from '@/types/gate';
import { planCrossingSlot } from '@/lib/engine/trip-planner';
import { formatIstClock } from '@/lib/engine/time';
import { pickLocale } from '@/lib/i18n/translations';

interface TripPlannerCardProps {
  gate: GateConfig;
  locale: Locale;
}

const ROUTINE_PRESETS = [
  {
    id: 'drop',
    time: '08:00',
    labelEn: 'School Drop 8:00',
    labelTa: 'பள்ளி காலை 8:00',
    labelKn: 'ಶಾಲೆ ಬೆಳಿಗ್ಗೆ 8:00',
    labelTe: 'స్కూల్ ఉదయం 8:00',
  },
  {
    id: 'office',
    time: '08:45',
    labelEn: 'Office 8:45',
    labelTa: 'அலுவலகம் 8:45',
    labelKn: 'ಕಚೇರಿ 8:45',
    labelTe: 'ఆఫీస్ 8:45',
  },
  {
    id: 'pickup',
    time: '15:15',
    labelEn: 'School Pickup 3:15',
    labelTa: 'பள்ளி மாலை 3:15',
    labelKn: 'ಶಾಲೆ ಮಧ್ಯಾಹ್ನ 3:15',
    labelTe: 'స్కూల్ మధ్యాహ్నం 3:15',
  },
  {
    id: 'evening',
    time: '18:05',
    labelEn: 'Evening 6:05',
    labelTa: 'மாலை 6:05',
    labelKn: 'ಸಂಜೆ 6:05',
    labelTe: 'సాయంత్రం 6:05',
  },
];

const SCHEDULES = hsraScheduleJson as TrainSchedule[];

export function TripPlannerCard({ gate, locale }: TripPlannerCardProps) {
  const [dayOffset, setDayOffset] = useState<0 | 1>(0);
  const [targetTime, setTargetTime] = useState<string>('08:00');

  const plan = useMemo(() => {
    const safeTime = /^\d{2}:\d{2}$/.test(targetTime) ? targetTime : '08:00';
    return planCrossingSlot({
      gate,
      schedules: SCHEDULES,
      targetDayOffset: dayOffset,
      targetClockHHMM: safeTime,
      now: new Date(),
    });
  }, [gate, dayOffset, targetTime]);

  const tone =
    plan.status === 'CLEAR'
      ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-100'
      : plan.status === 'CLOSE_CALL'
        ? 'border-amber-400/50 bg-amber-500/12 text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-100'
        : 'border-rose-400/50 bg-rose-500/12 text-rose-900 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-100';

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white/75 p-4 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-white/[0.04]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
          <CalendarCheck2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          {pickLocale(locale, {
            en: 'Plan a Crossing Slot',
            ta: 'பயண நேரத் திட்டமிடல்',
            kn: 'ದಾಟುವ ಸಮಯ ಯೋಜಿಸಿ',
            te: 'క్రాసింగ్ సమయం ప్లాన్ చేయండి',
          })}
        </h3>

        <div className="inline-flex rounded-full border border-slate-200/80 bg-slate-100/80 p-0.5 text-[11px] font-bold dark:border-white/10 dark:bg-white/[0.06]">
          <button
            type="button"
            onClick={() => setDayOffset(0)}
            className={`rounded-full px-2.5 py-0.5 transition ${
              dayOffset === 0
                ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {pickLocale(locale, {
              en: 'Today',
              ta: 'இன்று',
              kn: 'ಇಂದು',
              te: 'ఈరోజు',
            })}
          </button>
          <button
            type="button"
            onClick={() => setDayOffset(1)}
            className={`rounded-full px-2.5 py-0.5 transition ${
              dayOffset === 1
                ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {pickLocale(locale, {
              en: 'Tomorrow',
              ta: 'நாளை',
              kn: 'ನಾಳೆ',
              te: 'రేపు',
            })}
          </button>
        </div>
      </div>

      {/* Quick routine chips + custom time picker */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {ROUTINE_PRESETS.map((preset) => {
          const active = targetTime === preset.time;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => setTargetTime(preset.time)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                active
                  ? 'border-emerald-500 bg-emerald-600 text-white shadow-2xs'
                  : 'border-slate-200 bg-slate-50/80 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300'
              }`}
            >
              {pickLocale(locale, {
                en: preset.labelEn,
                ta: preset.labelTa,
                kn: preset.labelKn,
                te: preset.labelTe,
              })}
            </button>
          );
        })}

        <label className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 dark:border-white/15 dark:bg-slate-800 dark:text-slate-100">
          <Clock className="h-3.5 w-3.5 text-slate-400" />
          <input
            type="time"
            value={targetTime}
            onChange={(e) => setTargetTime(e.target.value)}
            aria-label="Target crossing time"
            className="bg-transparent font-mono text-xs font-bold outline-none"
          />
        </label>
      </div>

      {/* Slot Recommendation Card */}
      <div className={`mt-3 rounded-xl border p-3.5 ${tone}`}>
        <div className="flex items-start gap-2">
          {plan.doubleImpact ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
          ) : (
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 opacity-80" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold sm:text-sm">
              {pickLocale(locale, {
                en: plan.headlineEn,
                ta: plan.headlineTa,
                kn: plan.headlineKn,
                te: plan.headlineTe,
              })}
            </p>
            <p className="mt-1 text-xs leading-relaxed opacity-90">
              {pickLocale(locale, {
                en: plan.detailEn,
                ta: plan.detailTa,
                kn: plan.detailKn,
                te: plan.detailTe,
              })}
            </p>

            {plan.rushWindow && (
              <p className="mt-1.5 text-[11px] font-semibold opacity-85">
                {pickLocale(locale, {
                  en: plan.rushWindow.noteEn,
                  ta: plan.rushWindow.noteTa,
                  kn: plan.rushWindow.noteKn,
                  te: plan.rushWindow.noteTe,
                })}
              </p>
            )}

            {plan.conflictingTrains.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5 border-t border-black/10 pt-2 dark:border-white/10">
                {plan.conflictingTrains.map((tr) => (
                  <span
                    key={`${tr.trainNumber}-${tr.estimatedCrossingIso}`}
                    className="rounded-md bg-black/10 px-2 py-0.5 font-mono text-[10px] font-bold dark:bg-white/10"
                  >
                    {tr.trainNumber} · {formatIstClock(tr.estimatedCrossingIso)}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
