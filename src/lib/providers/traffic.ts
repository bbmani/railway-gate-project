import type { GateConfig, TrafficSnapshot } from '@/types/gate';
import { getCachedTraffic, saveCachedTraffic } from '@/lib/db/store';

const TRAFFIC_TTL_MS = 3 * 60 * 1000; // 3 minutes (~300 req/day vs 2,500/day free limit)

function buildFallbackTraffic(gate: GateConfig, now: Date): TrafficSnapshot {
  return {
    gateId: gate.id,
    currentSpeedKmh: 28,
    freeFlowSpeedKmh: 32,
    currentTravelTimeSec: 48,
    freeFlowTravelTimeSec: 42,
    congestionRatio: 0.88,
    roadClosure: false,
    confidence: null,
    provider: 'fallback',
    fetchedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + 2 * 60 * 1000).toISOString(),
  };
}

/**
 * Fetches live traffic speed & travel time directly on the road segment spanning the gate
 * using TomTom Traffic Flow Segment Data API v4.
 */
export async function getGateTraffic(
  gate: GateConfig,
  now: Date
): Promise<TrafficSnapshot> {
  const cached = await getCachedTraffic(gate.id);
  if (cached && Date.parse(cached.expiresAt) > now.getTime()) {
    return cached;
  }

  const apiKey = process.env.TOMTOM_API_KEY;
  if (!apiKey) {
    return cached ?? buildFallbackTraffic(gate, now);
  }

  const url = new URL(
    'https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/15/json'
  );
  url.searchParams.set('point', `${gate.lat},${gate.lng}`);
  url.searchParams.set('unit', 'KMPH');
  url.searchParams.set('key', apiKey);

  try {
    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 0 },
    });

    if (!res.ok) {
      return cached ?? buildFallbackTraffic(gate, now);
    }

    const json = await res.json();
    const flow = json?.flowSegmentData;
    if (!flow) {
      return cached ?? buildFallbackTraffic(gate, now);
    }

    const currentSpeedKmh = Number(flow.currentSpeed ?? 0);
    const freeFlowSpeedKmh = Math.max(1, Number(flow.freeFlowSpeed ?? 30));
    const currentTravelTimeSec = Number(flow.currentTravelTime ?? 45);
    const freeFlowTravelTimeSec = Math.max(1, Number(flow.freeFlowTravelTime ?? 40));
    const congestionRatio = Math.min(
      1,
      Math.max(0, Math.round((currentSpeedKmh / freeFlowSpeedKmh) * 100) / 100)
    );

    const snapshot: TrafficSnapshot = {
      gateId: gate.id,
      currentSpeedKmh,
      freeFlowSpeedKmh,
      currentTravelTimeSec,
      freeFlowTravelTimeSec,
      congestionRatio,
      roadClosure: Boolean(flow.roadClosure),
      confidence: typeof flow.confidence === 'number' ? flow.confidence : null,
      provider: 'tomtom',
      fetchedAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + TRAFFIC_TTL_MS).toISOString(),
    };

    await saveCachedTraffic(snapshot);
    return snapshot;
  } catch {
    return cached ?? buildFallbackTraffic(gate, now);
  }
}
