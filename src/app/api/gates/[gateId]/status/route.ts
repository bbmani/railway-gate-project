import { NextResponse } from 'next/server';
import type { GateDashboardPayload } from '@/types/gate';
import {
  getActiveGateReports,
  getAllGates,
  getSchedulesForStation,
} from '@/lib/db/store';
import {
  buildTimeline,
  computeTrainCrossings,
  mergeClosureWindows,
} from '@/lib/engine/crossing-windows';
import { fuseGateSignals } from '@/lib/engine/gate-fusion';
import { generateCommuteVerdict } from '@/lib/engine/verdict';
import { getHosurWeather } from '@/lib/providers/weather';
import { getGateTraffic } from '@/lib/providers/traffic';
import { getLiveTrainsForStation } from '@/lib/providers/rail';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ gateId: string }> }
) {
  const { gateId } = await context.params;
  const now = new Date();
  const url = new URL(request.url);
  const bypassCdnCache = url.searchParams.get('fresh') === '1';

  const { gates, backend } = await getAllGates();
  const gate = gates.find((g) => g.id === gateId);

  if (!gate) {
    return NextResponse.json(
      { error: `Unknown railway gate id: ${gateId}` },
      { status: 404 }
    );
  }

  const schedules = await getSchedulesForStation(gate.stationCode);

  // Fetch all live signals in parallel (each backed by its own TTL cache)
  const [liveTrains, traffic, weather, recentReports] = await Promise.all([
    getLiveTrainsForStation(gate.stationCode, schedules, now),
    getGateTraffic(gate, now),
    getHosurWeather(now),
    getActiveGateReports(gate.id, now),
  ]);

  const { allCrossings, todayCrossings } = computeTrainCrossings(
    gate,
    schedules,
    liveTrains,
    now
  );

  const mergedWindows = mergeClosureWindows(allCrossings);
  const timeline6h = buildTimeline(mergedWindows, now, 6);

  const fusion = fuseGateSignals({
    mergedWindows,
    allCrossings,
    reports: recentReports,
    traffic,
    now,
  });

  const verdict = generateCommuteVerdict({
    fusion,
    traffic,
    weather,
  });

  const payload: GateDashboardPayload = {
    gate,
    allGates: gates,
    fusion,
    verdict,
    timeline6h,
    todayTrains: todayCrossings,
    traffic,
    weather,
    recentReports,
    storageBackend: backend,
    updatedAt: now.toISOString(),
  };

  return NextResponse.json(payload, {
    headers: {
      'Cache-Control': bypassCdnCache
        ? 'no-store'
        : 'public, s-maxage=30, stale-while-revalidate=60',
    },
  });
}
