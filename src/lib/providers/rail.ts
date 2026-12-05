import type { LiveTrainStatus, TrainSchedule } from '@/types/gate';
import { getCachedLiveTrains, saveCachedLiveTrain } from '@/lib/db/store';
import { getIstDateInfo, istTimeToDate } from '@/lib/engine/time';

const LIVE_POLL_WINDOW_MS = 45 * 60 * 1000; // Only poll trains within ±45 mins of HSRA
const LIVE_CACHE_TTL_MS = 5 * 60 * 1000; // 5-minute TTL for active train status
const FALLBACK_COOLDOWN_MS = 10 * 60 * 1000; // Avoid hammering RapidAPI if quota/sub fails

interface RailFetchResult {
  delayMinutes: number;
  currentLocation: string | null;
  statusText: string | null;
  isCancelled: boolean;
  provider: 'rapidapi' | 'indianrailapi' | 'static';
}

/**
 * Fetches live status for a single train from RapidAPI (default host: irctc1.p.rapidapi.com)
 * or IndianRailAPI, returning null if unavailable or unsubscribed so we degrade gracefully.
 */
async function fetchLiveStatusForTrain(
  trainNumber: string,
  stationCode: string
): Promise<RailFetchResult | null> {
  const provider = (process.env.RAIL_PROVIDER ?? 'static').toLowerCase();
  const apiKey = process.env.RAIL_API_KEY;
  if (!apiKey || provider === 'static') {
    return null;
  }

  if (provider === 'rapidapi') {
    const apiHost = process.env.RAIL_API_HOST ?? 'irctc1.p.rapidapi.com';
    const url = `https://${apiHost}/api/v1/liveTrainStatus?trainNo=${encodeURIComponent(
      trainNumber
    )}&startDay=0`;

    try {
      const res = await fetch(url, {
        headers: {
          'x-rapidapi-key': apiKey,
          'x-rapidapi-host': apiHost,
        },
        signal: AbortSignal.timeout(5000),
        next: { revalidate: 0 },
      });

      if (!res.ok) {
        return null;
      }

      const payload = await res.json();
      const data = payload?.data;
      if (!data) return null;

      // Locate HSRA stop if returned in previous/upcoming station arrays
      const allStations: Array<Record<string, unknown>> = [
        ...(Array.isArray(data.previous_stations) ? data.previous_stations : []),
        ...(Array.isArray(data.upcoming_stations) ? data.upcoming_stations : []),
      ];
      const hsraStop = allStations.find(
        (s) =>
          String(s.station_code ?? '').toUpperCase() === stationCode.toUpperCase()
      );

      const rawDelay =
        hsraStop?.arrival_delay ??
        hsraStop?.dep_delay ??
        data.delay ??
        0;
      const delayMinutes = Number.isFinite(Number(rawDelay))
        ? Math.max(0, Math.round(Number(rawDelay)))
        : 0;

      const currentLocation =
        typeof data.current_station_name === 'string'
          ? data.current_station_name
          : null;
      const statusText =
        typeof data.new_message === 'string' && data.new_message.trim().length > 0
          ? data.new_message.trim()
          : delayMinutes > 0
            ? `Running ${delayMinutes} min late`
            : 'Running on time';

      const isCancelled = Boolean(
        data.is_cancelled ||
          statusText.toLowerCase().includes('cancelled')
      );

      return {
        delayMinutes,
        currentLocation,
        statusText,
        isCancelled,
        provider: 'rapidapi',
      };
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Smart-polled live train status loader:
 * - Reads cached statuses for today's IST service date
 * - Only queries RapidAPI for trains within ±45 minutes of HSRA whose cache expired
 * - Falls back silently to static schedule if RapidAPI is unsubscribed or rate-limited
 */
export async function getLiveTrainsForStation(
  stationCode: string,
  schedules: TrainSchedule[],
  now: Date
): Promise<Record<string, LiveTrainStatus>> {
  const { serviceDate, isoWeekday } = getIstDateInfo(now);
  const cachedMap = await getCachedLiveTrains(serviceDate);
  const nowMs = now.getTime();

  const todaysTrains = schedules.filter(
    (s) => s.stationCode === stationCode && s.runsOnDays.includes(isoWeekday)
  );

  const trainsToPoll: TrainSchedule[] = [];

  for (const train of todaysTrains) {
    const refClock = train.scheduledArrival ?? train.scheduledDeparture;
    if (!refClock) continue;

    const scheduledMs = istTimeToDate(serviceDate, refClock).getTime();
    const withinWindow = Math.abs(scheduledMs - nowMs) <= LIVE_POLL_WINDOW_MS;
    if (!withinWindow) continue;

    const existing = cachedMap[train.trainNumber];
    if (existing && Date.parse(existing.expiresAt) > nowMs) {
      continue;
    }

    trainsToPoll.push(train);
  }

  // Cap live polls to at most 3 concurrent trains per refresh to stay strictly within free quota
  const batch = trainsToPoll.slice(0, 3);

  await Promise.all(
    batch.map(async (train) => {
      const live = await fetchLiveStatusForTrain(train.trainNumber, stationCode);

      if (live) {
        const record: LiveTrainStatus = {
          trainNumber: train.trainNumber,
          serviceDate,
          delayMinutes: live.delayMinutes,
          liveArrivalIso: null,
          liveDepartureIso: null,
          currentLocation: live.currentLocation,
          statusText: live.statusText,
          isCancelled: live.isCancelled,
          provider: live.provider,
          fetchedAt: now.toISOString(),
          expiresAt: new Date(nowMs + LIVE_CACHE_TTL_MS).toISOString(),
        };
        await saveCachedLiveTrain(record);
        cachedMap[train.trainNumber] = record;
      } else {
        // Store short static cooldown record so repeated page loads don't retry failing external calls
        const fallbackRecord: LiveTrainStatus = {
          trainNumber: train.trainNumber,
          serviceDate,
          delayMinutes: 0,
          liveArrivalIso: null,
          liveDepartureIso: null,
          currentLocation: null,
          statusText: null,
          isCancelled: false,
          provider: 'static',
          fetchedAt: now.toISOString(),
          expiresAt: new Date(nowMs + FALLBACK_COOLDOWN_MS).toISOString(),
        };
        await saveCachedLiveTrain(fallbackRecord);
        cachedMap[train.trainNumber] = fallbackRecord;
      }
    })
  );

  // Key by both trainNumber and trainNumber:serviceDate for clean lookup
  const keyed: Record<string, LiveTrainStatus> = {};
  for (const [trainNo, record] of Object.entries(cachedMap)) {
    keyed[trainNo] = record;
    keyed[`${trainNo}:${record.serviceDate}`] = record;
  }

  return keyed;
}
