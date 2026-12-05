'use client';

import { MapPin } from 'lucide-react';
import type { ComputedTrainCrossing, GateConfig, Locale } from '@/types/gate';
import { pickLocale } from '@/lib/i18n/translations';

interface TrainTrackRadarProps {
  train: ComputedTrainCrossing;
  gate: Pick<GateConfig, 'code' | 'sideOfStation'>;
  nowMs: number;
  locale: Locale;
  compact?: boolean;
}

/**
 * Animated linear corridor radar showing the next train's approach
 * relative to Anekal Rd (AEK), Hosur (HSRA), Kelamangalam (KMLM), and the gate.
 */
export function TrainTrackRadar({
  train,
  gate,
  nowMs,
  locale,
  compact = false,
}: TrainTrackRadarProps) {
  const aekLabel = pickLocale(locale, {
    en: 'Anekal Rd',
    ta: 'ஆனேக்கல்',
    kn: 'ಆನೇಕಲ್ ರಸ್ತೆ',
    te: 'ఆనేకల్ రోడ్',
  });
  const hsraLabel = pickLocale(locale, {
    en: 'Hosur',
    ta: 'ஓசூர்',
    kn: 'ಹೊಸೂರು',
    te: 'హోసూరు',
  });
  const kmlmLabel = pickLocale(locale, {
    en: 'Kelamangalam',
    ta: 'கேளமங்கலம்',
    kn: 'ಕೆಲಮಂಗಲಂ',
    te: 'కెళమంగళం',
  });

  // Ordered nodes from North (Bengaluru side) -> South (Salem side)
  const nodes =
    gate.sideOfStation === 'north'
      ? [
          { code: 'AEK', label: aekLabel, isGate: false, pos: 6 },
          { code: gate.code, label: gate.code, isGate: true, pos: 46 },
          { code: 'HSRA', label: hsraLabel, isGate: false, pos: 68 },
          { code: 'KMLM', label: kmlmLabel, isGate: false, pos: 94 },
        ]
      : [
          { code: 'AEK', label: aekLabel, isGate: false, pos: 6 },
          { code: 'HSRA', label: hsraLabel, isGate: false, pos: 34 },
          { code: gate.code, label: gate.code, isGate: true, pos: 56 },
          { code: 'KMLM', label: kmlmLabel, isGate: false, pos: 94 },
        ];

  const gatePos = nodes.find((n) => n.isGate)?.pos ?? 50;
  const minsToCrossing = (Date.parse(train.estimatedCrossingIso) - nowMs) / 60000;

  // Map minutes-to-crossing onto [4..96] corridor percentage along direction of travel
  const horizonMin = 35;
  const clampedDelta = Math.max(-10, Math.min(horizonMin, minsToCrossing));
  const normalizedApproach = clampedDelta / horizonMin; // +1 far ahead, 0 at gate, -0.3 just passed

  let trainPct: number;
  if (train.direction === 'southbound') {
    // Travelling North (left) -> South (right)
    trainPct = gatePos - normalizedApproach * (gatePos - 6);
  } else {
    // Travelling South (right) -> North (left)
    trainPct = gatePos + normalizedApproach * (94 - gatePos);
  }
  trainPct = Math.max(4, Math.min(96, trainPct));

  const isImminent = minsToCrossing <= 10 && minsToCrossing >= -3;

  return (
    <div className={compact ? 'mt-2' : 'mt-3 rounded-xl bg-slate-50/80 p-3 dark:bg-white/[0.04]'}>
      <div className="relative flex h-7 items-center">
        {/* Track rail line */}
        <div className="absolute inset-x-2 top-1/2 h-1 -translate-y-1/2 rounded-full bg-slate-200/90 dark:bg-white/15" />

        {/* Active highlight segment between train and gate */}
        <div
          className={`absolute top-1/2 h-1 -translate-y-1/2 rounded-full transition-all duration-700 ${
            isImminent
              ? 'bg-rose-500'
              : 'bg-indigo-500/80 dark:bg-indigo-400/80'
          }`}
          style={{
            left: `${Math.min(trainPct, gatePos)}%`,
            width: `${Math.max(2, Math.abs(gatePos - trainPct))}%`,
          }}
        />

        {/* Station & Gate Nodes */}
        {nodes.map((node) => (
          <div
            key={node.code}
            style={{ left: `${node.pos}%` }}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
          >
            {node.isGate ? (
              <span className="block h-3.5 w-3.5 rounded-full border-2 border-white bg-rose-500 shadow-sm ring-2 ring-rose-500/30 dark:border-slate-900" />
            ) : (
              <span className="block h-2.5 w-2.5 rounded-full border-2 border-white bg-slate-400 dark:border-slate-900 dark:bg-slate-500" />
            )}
          </div>
        ))}

        {/* Moving Train Beacon */}
        <div
          style={{ left: `${trainPct}%` }}
          title={train.currentLocation ?? train.trainNameEn}
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-700"
        >
          <span
            className={`flex h-4 w-4 items-center justify-center rounded-full shadow-md ring-2 ring-white dark:ring-slate-900 ${
              isImminent ? 'bg-rose-600' : 'bg-indigo-600 dark:bg-indigo-400'
            }`}
          >
            <span className="h-1.5 w-1.5 animate-ping rounded-full bg-white" />
          </span>
        </div>
      </div>

      {/* Node labels */}
      <div className="relative mt-0.5 h-4 text-[9px] font-bold tracking-tight text-slate-500 dark:text-slate-400">
        {nodes.map((node) => (
          <span
            key={node.code}
            style={{ left: `${node.pos}%` }}
            className={`absolute -translate-x-1/2 whitespace-nowrap ${
              node.isGate ? 'text-rose-600 dark:text-rose-400' : ''
            }`}
          >
            {compact ? node.code : node.label}
          </span>
        ))}
      </div>

      {!compact && train.currentLocation && (
        <p className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span>
            {pickLocale(locale, {
              en: 'Live train position: ',
              ta: 'தற்போதைய இடம்: ',
              kn: 'ರೈಲಿನ ಪ್ರಸ್ತುತ ಸ್ಥಳ: ',
              te: 'రైలు ప్రస్తుత స్థానం: ',
            })}
            {train.currentLocation}
          </span>
        </p>
      )}
    </div>
  );
}
