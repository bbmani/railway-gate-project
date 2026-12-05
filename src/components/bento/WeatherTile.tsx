'use client';

import {
  ChevronRight,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  Droplets,
  Sun,
} from 'lucide-react';
import type { Locale, WeatherSnapshot } from '@/types/gate';
import { describeWeatherCode, pickLocale } from '@/lib/i18n/translations';

interface WeatherTileProps {
  weather: WeatherSnapshot;
  locale: Locale;
  onOpenDetail: () => void;
}

function WeatherGlyph({ code, className }: { code: number; className?: string }) {
  if (code === 0 || code === 1) return <Sun className={className} />;
  if (code === 45 || code === 48) return <CloudFog className={className} />;
  if (code >= 51 && code <= 55) return <CloudDrizzle className={className} />;
  if (code >= 61 && code <= 82) return <CloudRain className={className} />;
  if (code >= 95) return <CloudLightning className={className} />;
  return <Cloud className={className} />;
}

export function WeatherTile({
  weather,
  locale,
  onOpenDetail,
}: WeatherTileProps) {
  const maxRainProb = weather.hourlyForecast.reduce(
    (max, pt) => Math.max(max, pt.precipitationProbability),
    0
  );

  return (
    <button
      type="button"
      onClick={onOpenDetail}
      className="bento-tile bento-tile-interactive liquid-glass group flex h-full w-full flex-col justify-between overflow-hidden p-4 text-left sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500/15 text-amber-500 dark:bg-amber-400/20 dark:text-amber-300">
          <WeatherGlyph code={weather.weatherCode} className="h-4.5 w-4.5" />
        </span>
        <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
      </div>

      <div className="my-2.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {pickLocale(locale, {
            en: 'Hosur Climate',
            ta: 'ஓசூர் வானிலை',
            kn: 'ಹೊಸೂರು ಹವಾಮಾನ',
            te: 'హోసూరు వాతావరణం',
          })}
        </p>
        <div className="mt-0.5 flex items-baseline gap-1.5">
          <span className="font-mono text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white sm:text-3xl">
            {Math.round(weather.temperatureC)}°
          </span>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            / {Math.round(weather.apparentTempC)}°
          </span>
        </div>
        <p className="mt-0.5 truncate text-xs font-semibold text-slate-600 dark:text-slate-300">
          {describeWeatherCode(weather.weatherCode, locale)}
        </p>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1 font-medium">
          <Droplets className="h-3 w-3 text-sky-500" />
          {weather.humidityPct}%
        </span>
        <span
          className={`font-bold ${
            maxRainProb >= 50
              ? 'text-sky-600 dark:text-sky-300'
              : 'text-slate-400'
          }`}
        >
          {pickLocale(locale, {
            en: `${maxRainProb}% rain`,
            ta: `மழை ${maxRainProb}%`,
            kn: `ಮಳೆ ${maxRainProb}%`,
            te: `వర్షం ${maxRainProb}%`,
          })}
        </span>
      </div>
    </button>
  );
}
