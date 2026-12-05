'use client';

import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  Droplets,
  Sun,
  Wind,
} from 'lucide-react';
import type { Locale, WeatherSnapshot } from '@/types/gate';
import { describeWeatherCode, TRANSLATIONS } from '@/lib/i18n/translations';
import { formatIstClock } from '@/lib/engine/time';

interface WeatherCardProps {
  weather: WeatherSnapshot;
  locale: Locale;
}

function WeatherGlyph({ code, className }: { code: number; className?: string }) {
  if (code === 0 || code === 1) return <Sun className={className} />;
  if (code === 45 || code === 48) return <CloudFog className={className} />;
  if (code >= 51 && code <= 55) return <CloudDrizzle className={className} />;
  if (code >= 61 && code <= 82) return <CloudRain className={className} />;
  if (code >= 95) return <CloudLightning className={className} />;
  return <Cloud className={className} />;
}

export function WeatherCard({ weather, locale }: WeatherCardProps) {
  const t = TRANSLATIONS[locale];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
          <WeatherGlyph
            code={weather.weatherCode}
            className="h-4 w-4 text-amber-500 dark:text-amber-400"
          />
          {t.weatherTitle}
        </h3>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {describeWeatherCode(weather.weatherCode, locale)}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-3xl font-extrabold text-slate-900 dark:text-white">
            {Math.round(weather.temperatureC)}°C
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {t.feelsLike} {Math.round(weather.apparentTempC)}°C
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-1">
            <Droplets className="h-3.5 w-3.5 text-sky-500" />
            {weather.humidityPct}%
          </span>
          <span className="flex items-center gap-1">
            <Wind className="h-3.5 w-3.5 text-slate-400" />
            {Math.round(weather.windSpeedKmh)} km/h
          </span>
        </div>
      </div>

      {weather.hourlyForecast.length > 0 && (
        <div className="mt-3.5 border-t border-slate-100 pt-3 dark:border-slate-800">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            {t.rainChance}
          </p>
          <div className="grid grid-cols-6 gap-1.5">
            {weather.hourlyForecast.map((pt) => (
              <div
                key={pt.timeIso}
                className="flex flex-col items-center rounded-xl bg-slate-50 px-1.5 py-2 text-center dark:bg-slate-800/60"
              >
                <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  {formatIstClock(pt.timeIso).replace(':00 ', ' ')}
                </span>
                <WeatherGlyph
                  code={pt.weatherCode}
                  className="my-1 h-4 w-4 text-sky-500 dark:text-sky-400"
                />
                <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
                  {pt.temperatureC}°
                </span>
                <span
                  className={`text-[10px] font-semibold ${
                    pt.precipitationProbability >= 50
                      ? 'text-sky-600 dark:text-sky-300'
                      : 'text-slate-400'
                  }`}
                >
                  {pt.precipitationProbability}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
