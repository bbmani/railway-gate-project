import crypto from 'node:crypto';
import type {
  GateConfig,
  GateReport,
  LiveTrainStatus,
  ReportReasonTag,
  ReportStatus,
  TrafficSnapshot,
  TrainSchedule,
  WeatherSnapshot,
} from '@/types/gate';
import { GATES } from '@/data/gates';
import hsraScheduleJson from '@/data/hsra-schedule.json';
import { getSupabaseAdmin } from './supabase';

export interface NewReportInput {
  gateId: string;
  reportedStatus: ReportStatus;
  reasonTag: ReportReasonTag | null;
  reporterHash: string;
  nearGate: boolean;
  distanceMeters: number | null;
  trustWeight: number;
}

export interface RateLimitCheckResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

const REPORT_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes per device/IP hash
const REPORT_TTL_MS = 15 * 60 * 1000; // 15 minutes active report lifetime

// In-memory fallback store (used in dev without Supabase or if SQL migration hasn't run yet)
const memoryStore = {
  liveTrains: new Map<string, LiveTrainStatus>(),
  traffic: new Map<string, TrafficSnapshot>(),
  weather: new Map<string, WeatherSnapshot>(),
  reports: [] as (GateReport & { reporterHash: string })[],
};

export function getCuratedSchedules(): TrainSchedule[] {
  return hsraScheduleJson as TrainSchedule[];
}

export async function getAllGates(): Promise<{
  gates: GateConfig[];
  backend: 'supabase' | 'memory';
}> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { gates: GATES, backend: 'memory' };
  }

  try {
    const { data, error } = await supabase
      .from('gates')
      .select('*')
      .eq('is_active', true)
      .order('code', { ascending: true });

    if (error || !data || data.length === 0) {
      return { gates: GATES, backend: 'memory' };
    }

    const staticById = new Map(GATES.map((g) => [g.id, g]));
    const dbGates: GateConfig[] = data.map((row) => {
      const staticMatch = staticById.get(row.id);
      return {
        id: row.id,
        code: row.code,
        nameEn: row.name_en,
        nameTa: row.name_ta,
        nameKn: staticMatch?.nameKn,
        nameTe: staticMatch?.nameTe,
        landmarkEn: row.landmark_en,
        landmarkTa: row.landmark_ta,
        landmarkKn: staticMatch?.landmarkKn,
        landmarkTe: staticMatch?.landmarkTe,
        lat: row.lat,
        lng: row.lng,
        stationCode: row.station_code,
        sideOfStation: row.side_of_station,
        approachOffsetMin: row.approach_offset_min,
        departOffsetMin: row.depart_offset_min,
        closureBeforeMin: row.closure_before_min,
        closureAfterMin: row.closure_after_min,
        isActive: row.is_active,
      };
    });

    // Merge any newly configured gates from src/data/gates.ts and seed them idempotently
    const dbIds = new Set(dbGates.map((g) => g.id));
    const missingStatic = GATES.filter((g) => g.isActive && !dbIds.has(g.id));
    if (missingStatic.length > 0) {
      void supabase.from('gates').upsert(
        missingStatic.map((g) => ({
          id: g.id,
          code: g.code,
          name_en: g.nameEn,
          name_ta: g.nameTa,
          landmark_en: g.landmarkEn,
          landmark_ta: g.landmarkTa,
          lat: g.lat,
          lng: g.lng,
          station_code: g.stationCode,
          side_of_station: g.sideOfStation,
          approach_offset_min: g.approachOffsetMin,
          depart_offset_min: g.departOffsetMin,
          closure_before_min: g.closureBeforeMin,
          closure_after_min: g.closureAfterMin,
          is_active: g.isActive,
        })),
        { onConflict: 'id', ignoreDuplicates: true }
      );
    }

    const mergedGates = [...dbGates, ...missingStatic].sort((a, b) =>
      a.code.localeCompare(b.code)
    );

    return { gates: mergedGates, backend: 'supabase' };
  } catch {
    return { gates: GATES, backend: 'memory' };
  }
}

export async function getSchedulesForStation(
  stationCode: string
): Promise<TrainSchedule[]> {
  const curated = getCuratedSchedules().filter(
    (s) => s.stationCode === stationCode
  );
  const supabase = getSupabaseAdmin();
  if (!supabase) return curated;

  try {
    const { data, error } = await supabase
      .from('train_schedules')
      .select('*')
      .eq('station_code', stationCode)
      .eq('is_active', true);

    if (error || !data || data.length === 0) {
      return curated;
    }

    return data.map((row) => ({
      trainNumber: row.train_number,
      trainNameEn: row.train_name_en,
      trainNameTa: row.train_name_ta,
      trainType: row.train_type,
      stationCode: row.station_code,
      direction: row.direction,
      originCode: row.origin_code,
      destinationCode: row.destination_code,
      scheduledArrival: row.scheduled_arrival,
      scheduledDeparture: row.scheduled_departure,
      runsOnDays: row.runs_on_days,
      terminatesAtStation: row.terminates_at_station,
      originatesAtStation: row.originates_at_station,
    }));
  } catch {
    return curated;
  }
}

export async function getCachedWeather(
  locationKey: string
): Promise<WeatherSnapshot | null> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('weather_cache')
        .select('*')
        .eq('location_key', locationKey)
        .maybeSingle();

      if (!error && data) {
        return {
          locationKey: data.location_key,
          temperatureC: data.temperature_c,
          apparentTempC: data.apparent_temp_c,
          humidityPct: data.humidity_pct,
          windSpeedKmh: data.wind_speed_kmh,
          weatherCode: data.weather_code,
          precipitationMm: data.precipitation_mm,
          hourlyForecast: Array.isArray(data.hourly_forecast)
            ? data.hourly_forecast
            : [],
          fetchedAt: data.fetched_at,
          expiresAt: data.expires_at,
        };
      }
    } catch {
      // Fallback to memory cache below
    }
  }

  return memoryStore.weather.get(locationKey) ?? null;
}

export async function saveCachedWeather(
  snapshot: WeatherSnapshot
): Promise<void> {
  memoryStore.weather.set(snapshot.locationKey, snapshot);
  const supabase = getSupabaseAdmin();
  if (!supabase) return;

  try {
    await supabase.from('weather_cache').upsert(
      {
        location_key: snapshot.locationKey,
        temperature_c: snapshot.temperatureC,
        apparent_temp_c: snapshot.apparentTempC,
        humidity_pct: snapshot.humidityPct,
        wind_speed_kmh: snapshot.windSpeedKmh,
        weather_code: snapshot.weatherCode,
        precipitation_mm: snapshot.precipitationMm,
        hourly_forecast: snapshot.hourlyForecast,
        fetched_at: snapshot.fetchedAt,
        expires_at: snapshot.expiresAt,
      },
      { onConflict: 'location_key' }
    );
  } catch {
    // Keep memory cache working if DB migration hasn't run yet
  }
}

export async function getCachedTraffic(
  gateId: string
): Promise<TrafficSnapshot | null> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('traffic_cache')
        .select('*')
        .eq('gate_id', gateId)
        .maybeSingle();

      if (!error && data) {
        return {
          gateId: data.gate_id,
          currentSpeedKmh: data.current_speed_kmh,
          freeFlowSpeedKmh: data.free_flow_speed_kmh,
          currentTravelTimeSec: data.current_travel_time_sec,
          freeFlowTravelTimeSec: data.free_flow_travel_time_sec,
          congestionRatio: data.congestion_ratio,
          roadClosure: data.road_closure,
          confidence: data.confidence,
          provider: data.provider === 'tomtom' ? 'tomtom' : 'fallback',
          fetchedAt: data.fetched_at,
          expiresAt: data.expires_at,
        };
      }
    } catch {
      // Fall back to memory
    }
  }

  return memoryStore.traffic.get(gateId) ?? null;
}

export async function saveCachedTraffic(
  snapshot: TrafficSnapshot
): Promise<void> {
  memoryStore.traffic.set(snapshot.gateId, snapshot);
  const supabase = getSupabaseAdmin();
  if (!supabase) return;

  try {
    await supabase.from('traffic_cache').upsert(
      {
        gate_id: snapshot.gateId,
        current_speed_kmh: snapshot.currentSpeedKmh,
        free_flow_speed_kmh: snapshot.freeFlowSpeedKmh,
        current_travel_time_sec: snapshot.currentTravelTimeSec,
        free_flow_travel_time_sec: snapshot.freeFlowTravelTimeSec,
        congestion_ratio: snapshot.congestionRatio,
        road_closure: snapshot.roadClosure,
        confidence: snapshot.confidence,
        provider: snapshot.provider,
        fetched_at: snapshot.fetchedAt,
        expires_at: snapshot.expiresAt,
      },
      { onConflict: 'gate_id' }
    );
  } catch {
    // Non-fatal fallback
  }
}

export async function getCachedLiveTrains(
  serviceDate: string
): Promise<Record<string, LiveTrainStatus>> {
  const result: Record<string, LiveTrainStatus> = {};

  for (const [key, value] of memoryStore.liveTrains.entries()) {
    if (key.endsWith(`:${serviceDate}`)) {
      result[value.trainNumber] = value;
    }
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return result;

  try {
    const { data, error } = await supabase
      .from('live_train_cache')
      .select('*')
      .eq('service_date', serviceDate);

    if (!error && data) {
      for (const row of data) {
        result[row.train_number] = {
          trainNumber: row.train_number,
          serviceDate: row.service_date,
          delayMinutes: row.delay_minutes,
          liveArrivalIso: row.live_arrival_iso,
          liveDepartureIso: row.live_departure_iso,
          currentLocation: row.current_location,
          statusText: row.status_text,
          isCancelled: row.is_cancelled,
          provider: row.provider,
          fetchedAt: row.fetched_at,
          expiresAt: row.expires_at,
        };
      }
    }
  } catch {
    // Use memory result
  }

  return result;
}

export async function saveCachedLiveTrain(
  status: LiveTrainStatus
): Promise<void> {
  memoryStore.liveTrains.set(
    `${status.trainNumber}:${status.serviceDate}`,
    status
  );
  const supabase = getSupabaseAdmin();
  if (!supabase) return;

  try {
    await supabase.from('live_train_cache').upsert(
      {
        train_number: status.trainNumber,
        service_date: status.serviceDate,
        delay_minutes: status.delayMinutes,
        live_arrival_iso: status.liveArrivalIso,
        live_departure_iso: status.liveDepartureIso,
        current_location: status.currentLocation,
        status_text: status.statusText,
        is_cancelled: status.isCancelled,
        provider: status.provider,
        fetched_at: status.fetchedAt,
        expires_at: status.expiresAt,
      },
      { onConflict: 'train_number,service_date' }
    );
  } catch {
    // Non-fatal fallback
  }
}

export async function getActiveGateReports(
  gateId: string,
  now: Date
): Promise<GateReport[]> {
  const nowIso = now.toISOString();
  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('gate_reports')
        .select(
          'id, gate_id, reported_status, reason_tag, near_gate, distance_meters, trust_weight, created_at, expires_at'
        )
        .eq('gate_id', gateId)
        .gt('expires_at', nowIso)
        .order('created_at', { ascending: false })
        .limit(20);

      if (!error && data) {
        return data.map((row) => ({
          id: row.id,
          gateId: row.gate_id,
          reportedStatus: row.reported_status,
          reasonTag: row.reason_tag,
          nearGate: row.near_gate,
          distanceMeters: row.distance_meters,
          trustWeight: row.trust_weight,
          createdAt: row.created_at,
          expiresAt: row.expires_at,
        }));
      }
    } catch {
      // Fallback to memory below
    }
  }

  return memoryStore.reports
    .filter((r) => r.gateId === gateId && r.expiresAt > nowIso)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 20)
    .map(({ reporterHash: _ignored, ...publicReport }) => publicReport);
}

export async function checkReportRateLimit(
  reporterHash: string,
  now: Date
): Promise<RateLimitCheckResult> {
  const cutoffIso = new Date(now.getTime() - REPORT_COOLDOWN_MS).toISOString();
  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('gate_reports')
        .select('created_at')
        .eq('reporter_hash', reporterHash)
        .gt('created_at', cutoffIso)
        .order('created_at', { ascending: false })
        .limit(1);

      if (!error && data && data.length > 0) {
        const lastMs = new Date(data[0].created_at).getTime();
        const remainingMs = Math.max(0, lastMs + REPORT_COOLDOWN_MS - now.getTime());
        return {
          allowed: false,
          retryAfterSeconds: Math.ceil(remainingMs / 1000),
        };
      }
      if (!error) {
        return { allowed: true, retryAfterSeconds: 0 };
      }
    } catch {
      // Fallback to memory check
    }
  }

  const latestMemory = memoryStore.reports
    .filter((r) => r.reporterHash === reporterHash && r.createdAt > cutoffIso)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  if (latestMemory) {
    const lastMs = new Date(latestMemory.createdAt).getTime();
    const remainingMs = Math.max(0, lastMs + REPORT_COOLDOWN_MS - now.getTime());
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(remainingMs / 1000),
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export async function insertGateReport(
  input: NewReportInput,
  now: Date
): Promise<{ report: GateReport; backend: 'supabase' | 'memory' }> {
  const createdAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + REPORT_TTL_MS).toISOString();
  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('gate_reports')
        .insert({
          gate_id: input.gateId,
          reported_status: input.reportedStatus,
          reason_tag: input.reasonTag,
          reporter_hash: input.reporterHash,
          near_gate: input.nearGate,
          distance_meters: input.distanceMeters,
          trust_weight: input.trustWeight,
          created_at: createdAt,
          expires_at: expiresAt,
        })
        .select(
          'id, gate_id, reported_status, reason_tag, near_gate, distance_meters, trust_weight, created_at, expires_at'
        )
        .single();

      if (!error && data) {
        return {
          backend: 'supabase',
          report: {
            id: data.id,
            gateId: data.gate_id,
            reportedStatus: data.reported_status,
            reasonTag: data.reason_tag,
            nearGate: data.near_gate,
            distanceMeters: data.distance_meters,
            trustWeight: data.trust_weight,
            createdAt: data.created_at,
            expiresAt: data.expires_at,
          },
        };
      }
    } catch {
      // Fallback to memory below
    }
  }

  const memReport: GateReport & { reporterHash: string } = {
    id: crypto.randomUUID(),
    gateId: input.gateId,
    reportedStatus: input.reportedStatus,
    reasonTag: input.reasonTag,
    reporterHash: input.reporterHash,
    nearGate: input.nearGate,
    distanceMeters: input.distanceMeters,
    trustWeight: input.trustWeight,
    createdAt,
    expiresAt,
  };
  memoryStore.reports.push(memReport);

  const { reporterHash: _ignored, ...publicReport } = memReport;
  return { backend: 'memory', report: publicReport };
}
