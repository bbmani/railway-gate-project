import type { HourlyWeatherPoint, WeatherSnapshot } from '@/types/gate';
import { getCachedWeather, saveCachedWeather } from '@/lib/db/store';

const HOSUR_LAT = 12.7409;
const HOSUR_LNG = 77.8253;
const WEATHER_TTL_MS = 15 * 60 * 1000; // 15 minutes

function buildFallbackWeather(now: Date): WeatherSnapshot {
  const fetchedAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + 5 * 60 * 1000).toISOString();
  return {
    locationKey: 'hosur',
    temperatureC: 26,
    apparentTempC: 27,
    humidityPct: 62,
    windSpeedKmh: 10,
    weatherCode: 2,
    precipitationMm: 0,
    hourlyForecast: [],
    fetchedAt,
    expiresAt,
  };
}

export async function getHosurWeather(now: Date): Promise<WeatherSnapshot> {
  const cached = await getCachedWeather('hosur');
  if (cached && Date.parse(cached.expiresAt) > now.getTime()) {
    return cached;
  }

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(HOSUR_LAT));
  url.searchParams.set('longitude', String(HOSUR_LNG));
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m'
  );
  url.searchParams.set(
    'hourly',
    'temperature_2m,precipitation_probability,weather_code'
  );
  url.searchParams.set('timezone', 'Asia/Kolkata');
  url.searchParams.set('forecast_days', '2');

  try {
    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 0 },
    });

    if (!res.ok) {
      return cached ?? buildFallbackWeather(now);
    }

    const data = await res.json();
    const current = data.current;
    const hourly = data.hourly;

    const hourlyForecast: HourlyWeatherPoint[] = [];
    if (hourly && Array.isArray(hourly.time)) {
      const nowMs = now.getTime();
      for (let i = 0; i < hourly.time.length; i++) {
        // Open-Meteo returns local IST strings without offset when timezone=Asia/Kolkata
        const rawTime: string = hourly.time[i];
        const timeIso = rawTime.includes('+') || rawTime.endsWith('Z')
          ? rawTime
          : `${rawTime}:00+05:30`;
        const parsedMs = Date.parse(timeIso);
        if (!Number.isNaN(parsedMs) && parsedMs >= nowMs - 30 * 60 * 1000) {
          hourlyForecast.push({
            timeIso: new Date(parsedMs).toISOString(),
            temperatureC: Math.round(hourly.temperature_2m?.[i] ?? 26),
            precipitationProbability: Math.round(
              hourly.precipitation_probability?.[i] ?? 0
            ),
            weatherCode: Number(hourly.weather_code?.[i] ?? 2),
          });
          if (hourlyForecast.length >= 6) break;
        }
      }
    }

    const snapshot: WeatherSnapshot = {
      locationKey: 'hosur',
      temperatureC: Math.round((current?.temperature_2m ?? 26) * 10) / 10,
      apparentTempC: Math.round((current?.apparent_temperature ?? 27) * 10) / 10,
      humidityPct: Math.round(current?.relative_humidity_2m ?? 60),
      windSpeedKmh: Math.round((current?.wind_speed_10m ?? 10) * 10) / 10,
      weatherCode: Number(current?.weather_code ?? 2),
      precipitationMm: Number(current?.precipitation ?? 0),
      hourlyForecast,
      fetchedAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + WEATHER_TTL_MS).toISOString(),
    };

    await saveCachedWeather(snapshot);
    return snapshot;
  } catch {
    return cached ?? buildFallbackWeather(now);
  }
}
