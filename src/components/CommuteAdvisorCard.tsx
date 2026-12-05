'use client';

import { useState } from 'react';
import {
  Compass,
  ExternalLink,
  LocateFixed,
  Navigation,
  Route,
} from 'lucide-react';
import type {
  FusionResult,
  GateConfig,
  Locale,
  TrafficSnapshot,
} from '@/types/gate';
import {
  estimateTravelToGate,
  evaluateCanIMakeIt,
  getAlternateDetours,
  HOSUR_ORIGIN_PRESETS,
  type MakeItAssessment,
} from '@/lib/engine/commute-eta';
import { pickLocale } from '@/lib/i18n/translations';

interface CommuteAdvisorCardProps {
  gate: GateConfig;
  fusion: FusionResult;
  traffic: TrafficSnapshot;
  locale: Locale;
}

export function CommuteAdvisorCard({
  gate,
  fusion,
  traffic,
  locale,
}: CommuteAdvisorCardProps) {
  const [selectedOriginId, setSelectedOriginId] = useState<string>('bus-stand');
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const detours = getAlternateDetours(gate, fusion);

  let assessment: MakeItAssessment | null = null;
  if (selectedOriginId === 'gps' && gpsCoords) {
    const travel = estimateTravelToGate({
      originLat: gpsCoords.lat,
      originLng: gpsCoords.lng,
      gate,
      traffic,
    });
    assessment = evaluateCanIMakeIt({
      etaMinutes: travel.etaMinutes,
      distanceKm: travel.distanceKm,
      fusion,
    });
  } else {
    const preset =
      HOSUR_ORIGIN_PRESETS.find((p) => p.id === selectedOriginId) ??
      HOSUR_ORIGIN_PRESETS[0];
    const travel = estimateTravelToGate({
      originLat: preset.lat,
      originLng: preset.lng,
      gate,
      traffic,
    });
    assessment = evaluateCanIMakeIt({
      etaMinutes: travel.etaMinutes,
      distanceKm: travel.distanceKm,
      fusion,
    });
  }

  function handleUseGps() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError(
        pickLocale(locale, {
          en: 'GPS not supported in this browser',
          ta: 'இந்த உலாவியில் GPS ஆதரவு இல்லை',
          kn: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ GPS ಬೆಂಬಲವಿಲ್ಲ',
          te: 'ఈ బ్రౌజర్‌లో GPS సపోర్ట్ లేదు',
        })
      );
      return;
    }

    setLocating(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setSelectedOriginId('gps');
        setLocating(false);
      },
      () => {
        setGpsError(
          pickLocale(locale, {
            en: 'Location permission denied — pick a Hosur landmark below',
            ta: 'GPS அனுமதி கிடைக்கவில்லை — கீழே உள்ள இடத்தை தேர்ந்தெடுக்கவும்',
            kn: 'ಸ್ಥಳ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ — ಕೆಳಗಿನ ಹೊಸೂರು ಸ್ಥಳವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
            te: 'లొకేషన్ అనుమతి నిరాకరించబడింది — క్రింది హోసూరు ప్రాంతాన్ని ఎంచుకోండి',
          })
        );
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 4500, maximumAge: 60000 }
    );
  }

  const badgeTone =
    assessment.status === 'MAKE_IT'
      ? 'border-emerald-400/50 bg-emerald-500/12 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200'
      : assessment.status === 'TIGHT'
        ? 'border-amber-400/50 bg-amber-500/12 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200'
        : 'border-rose-400/50 bg-rose-500/12 text-rose-800 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200';

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white/75 p-4 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-white/[0.04]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
          <Compass className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          {pickLocale(locale, {
            en: 'Can I Make It? & Detour Check',
            ta: 'நான் கடந்துவிட முடியுமா? & மாற்றுப் பாதை',
            kn: 'ನಾನು ದಾಟಬಹುದೇ? & ಪರ್ಯಾಯ ಮಾರ್ಗ',
            te: 'నేను దాటగలనా? & ప్రత్యామ్నాయ మార్గం',
          })}
        </h3>

        <button
          type="button"
          onClick={handleUseGps}
          disabled={locating}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
            selectedOriginId === 'gps'
              ? 'bg-sky-600 text-white'
              : 'bg-sky-500/12 text-sky-700 hover:bg-sky-500/20 dark:bg-sky-400/15 dark:text-sky-300'
          }`}
        >
          <LocateFixed className="h-3 w-3" />
          {locating
            ? '...'
            : pickLocale(locale, {
                en: 'My Live GPS',
                ta: 'என் GPS இடம்',
                kn: 'ನನ್ನ GPS ಸ್ಥಳ',
                te: 'నా GPS స్థానం',
              })}
        </button>
      </div>

      {/* Quick Hosur Origin Landmark Chips */}
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {HOSUR_ORIGIN_PRESETS.map((preset) => {
          const active = selectedOriginId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setSelectedOriginId(preset.id);
                setGpsError(null);
              }}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                active
                  ? 'border-sky-500 bg-sky-600 text-white shadow-2xs'
                  : 'border-slate-200 bg-slate-50/80 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:bg-white/10'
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
      </div>

      {gpsError && (
        <p className="mt-2 text-[11px] font-medium text-amber-700 dark:text-amber-300">
          {gpsError}
        </p>
      )}

      {/* Personalized ETA Verdict */}
      <div className={`mt-3 rounded-xl border p-3 ${badgeTone}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-extrabold sm:text-sm">
            {pickLocale(locale, {
              en: assessment.headlineEn,
              ta: assessment.headlineTa,
              kn: assessment.headlineKn,
              te: assessment.headlineTe,
            })}
          </p>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/10 px-2 py-0.5 font-mono text-[11px] font-bold dark:bg-white/10">
            <Navigation className="h-3 w-3" />~{assessment.etaMinutes}m ·{' '}
            {assessment.distanceKm} km
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed opacity-90">
          {pickLocale(locale, {
            en: assessment.detailEn,
            ta: assessment.detailTa,
            kn: assessment.detailKn,
            te: assessment.detailTe,
          })}
        </p>
      </div>

      {/* Alternate Overbridge / Bypass Detour Comparison */}
      <div className="mt-3.5 border-t border-slate-200/70 pt-3 dark:border-white/10">
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <Route className="h-3.5 w-3.5" />
          {pickLocale(locale, {
            en: 'No-Gate Alternate Detours (Google Maps)',
            ta: 'ரயில்வே கேட் இல்லாத மாற்றுப் பாதைகள்',
            kn: 'ರೈಲ್ವೆ ಗೇಟ್ ಇಲ್ಲದ ಪರ್ಯಾಯ ಮಾರ್ಗಗಳು',
            te: 'రైల్వే గేట్ లేని ప్రత్యామ్నాయ మార్గాలు',
          })}
        </p>

        <div className="mt-2 space-y-2">
          {detours.map((detour) => (
            <a
              key={detour.id}
              href={detour.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/75 px-3 py-2.5 transition hover:border-sky-400/60 hover:bg-sky-50/50 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-sky-400/40 dark:hover:bg-sky-500/10"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                    {pickLocale(locale, {
                      en: detour.nameEn,
                      ta: detour.nameTa,
                      kn: detour.nameKn,
                      te: detour.nameTe,
                    })}
                  </span>
                  {detour.recommended && (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300">
                      {pickLocale(locale, {
                        en: 'FASTER NOW',
                        ta: 'விரைவானது',
                        kn: 'ಈಗ ವೇಗವಾಗಿದೆ',
                        te: 'ఇప్పుడు వేగవంతం',
                      })}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {pickLocale(locale, {
                    en: detour.noteEn,
                    ta: detour.noteTa,
                    kn: detour.noteKn,
                    te: detour.noteTe,
                  })}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 text-xs font-bold text-sky-600 dark:text-sky-400">
                <span className="font-mono">+{detour.extraMinutes}m</span>
                <ExternalLink className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
