import { DEFAULT_GATE_ID } from '@/data/gates';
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
import { DashboardClient } from '@/components/DashboardClient';
import type { GateDashboardPayload } from '@/types/gate';

export const dynamic = 'force-dynamic';

async function loadInitialDashboard(): Promise<GateDashboardPayload> {
  const now = new Date();
  const { gates, backend } = await getAllGates();
  const gate = gates.find((g) => g.id === DEFAULT_GATE_ID) ?? gates[0];
  const schedules = await getSchedulesForStation(gate.stationCode);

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

  return {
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
}

export default async function HomePage() {
  const initialPayload = await loadInitialDashboard();
  return <DashboardClient initialPayload={initialPayload} />;
}
