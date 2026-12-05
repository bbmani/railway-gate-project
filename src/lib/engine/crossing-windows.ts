import type {
  ComputedTrainCrossing,
  GateConfig,
  LiveTrainStatus,
  MergedClosureWindow,
  TimelineSegment,
  TrainSchedule,
} from '@/types/gate';
import {
  getIstDateInfo,
  istTimeToDate,
  shiftIstServiceDate,
} from './time';

const MIN_MS = 60 * 1000;
const MERGE_GAP_MS = 2 * MIN_MS; // Merge back-to-back closures if gap <= 2 minutes

/**
 * Determines whether a train physically traverses this level crossing.
 * Through-trains cross both sides of HSRA.
 * Trains originating/terminating at HSRA only cross the side facing their route.
 */
export function doesTrainCrossGate(
  train: TrainSchedule,
  gate: GateConfig
): boolean {
  if (!train.originatesAtStation && !train.terminatesAtStation) {
    return true;
  }

  // North side (towards Bengaluru/Anekal):
  // - Southbound trains arriving from Bengaluru terminate at HSRA -> cross north gate
  // - Northbound trains originating at HSRA heading to Bengaluru -> cross north gate
  if (gate.sideOfStation === 'north') {
    if (train.terminatesAtStation && train.direction === 'southbound') {
      return true;
    }
    if (train.originatesAtStation && train.direction === 'northbound') {
      return true;
    }
    return false;
  }

  // South side (towards Salem/Kelamangalam):
  if (train.terminatesAtStation && train.direction === 'northbound') {
    return true;
  }
  if (train.originatesAtStation && train.direction === 'southbound') {
    return true;
  }
  return false;
}

/**
 * Computes estimated gate crossing and closure window for a single train on a service date.
 */
function computeSingleCrossing(
  train: TrainSchedule,
  gate: GateConfig,
  serviceDate: string,
  live: LiveTrainStatus | undefined
): ComputedTrainCrossing | null {
  if (!doesTrainCrossGate(train, gate)) {
    return null;
  }

  // Is this train approaching HSRA from the gate's side, or departing HSRA toward the gate's side?
  const approachingFromGateSide =
    (gate.sideOfStation === 'north' && train.direction === 'southbound') ||
    (gate.sideOfStation === 'south' && train.direction === 'northbound');

  const referenceClock = approachingFromGateSide
    ? train.scheduledArrival ?? train.scheduledDeparture
    : train.scheduledDeparture ?? train.scheduledArrival;

  if (!referenceClock) return null;

  const scheduledStationDate = istTimeToDate(serviceDate, referenceClock);
  const delayMinutes = live && !live.isCancelled ? live.delayMinutes : 0;
  const isLive = Boolean(live && live.provider !== 'static');
  const isCancelled = Boolean(live?.isCancelled);

  let effectiveStationMs = scheduledStationDate.getTime() + delayMinutes * MIN_MS;
  if (live && !live.isCancelled) {
    const liveIso = approachingFromGateSide
      ? live.liveArrivalIso ?? live.liveDepartureIso
      : live.liveDepartureIso ?? live.liveArrivalIso;
    if (liveIso) {
      const parsed = Date.parse(liveIso);
      if (!Number.isNaN(parsed)) {
        effectiveStationMs = parsed;
      }
    }
  }

  const crossingMs = approachingFromGateSide
    ? effectiveStationMs - gate.approachOffsetMin * MIN_MS
    : effectiveStationMs + gate.departOffsetMin * MIN_MS;

  const windowStartMs = crossingMs - gate.closureBeforeMin * MIN_MS;
  const windowEndMs = crossingMs + gate.closureAfterMin * MIN_MS;

  return {
    trainNumber: train.trainNumber,
    trainNameEn: train.trainNameEn,
    trainNameTa: train.trainNameTa,
    trainType: train.trainType,
    direction: train.direction,
    originCode: train.originCode,
    destinationCode: train.destinationCode,
    scheduledStationTimeIso: scheduledStationDate.toISOString(),
    estimatedCrossingIso: new Date(crossingMs).toISOString(),
    windowStartIso: new Date(windowStartMs).toISOString(),
    windowEndIso: new Date(windowEndMs).toISOString(),
    delayMinutes,
    isLive,
    isCancelled,
    currentLocation: live?.currentLocation ?? null,
    statusText: live?.statusText ?? null,
  };
}

/**
 * Computes all crossings across yesterday, today, and tomorrow (IST) so midnight
 * rollovers and 6-hour lookaheads are seamless.
 */
export function computeTrainCrossings(
  gate: GateConfig,
  schedules: TrainSchedule[],
  liveByKey: Record<string, LiveTrainStatus>,
  now: Date
): {
  allCrossings: ComputedTrainCrossing[];
  todayCrossings: ComputedTrainCrossing[];
  todayServiceDate: string;
} {
  const { serviceDate: todayDate } = getIstDateInfo(now);
  const dates = [-1, 0, 1].map((delta) => shiftIstServiceDate(todayDate, delta));

  const allCrossings: ComputedTrainCrossing[] = [];
  const todayCrossings: ComputedTrainCrossing[] = [];

  for (const { serviceDate, isoWeekday } of dates) {
    for (const train of schedules) {
      if (!train.runsOnDays.includes(isoWeekday)) continue;
      const live =
        liveByKey[`${train.trainNumber}:${serviceDate}`] ??
        (serviceDate === todayDate ? liveByKey[train.trainNumber] : undefined);

      const crossing = computeSingleCrossing(train, gate, serviceDate, live);
      if (!crossing) continue;

      if (!crossing.isCancelled) {
        allCrossings.push(crossing);
      }
      if (serviceDate === todayDate) {
        todayCrossings.push(crossing);
      }
    }
  }

  allCrossings.sort(
    (a, b) => Date.parse(a.estimatedCrossingIso) - Date.parse(b.estimatedCrossingIso)
  );
  todayCrossings.sort(
    (a, b) => Date.parse(a.estimatedCrossingIso) - Date.parse(b.estimatedCrossingIso)
  );

  return {
    allCrossings,
    todayCrossings,
    todayServiceDate: todayDate,
  };
}

/**
 * Merges overlapping or near-contiguous train closure windows into continuous closed blocks.
 */
export function mergeClosureWindows(
  crossings: ComputedTrainCrossing[]
): MergedClosureWindow[] {
  const active = crossings.filter((c) => !c.isCancelled);
  if (active.length === 0) return [];

  const sorted = [...active].sort(
    (a, b) => Date.parse(a.windowStartIso) - Date.parse(b.windowStartIso)
  );

  const merged: MergedClosureWindow[] = [];

  for (const crossing of sorted) {
    const startMs = Date.parse(crossing.windowStartIso);
    const endMs = Date.parse(crossing.windowEndIso);
    const last = merged[merged.length - 1];

    if (!last) {
      merged.push({
        startIso: crossing.windowStartIso,
        endIso: crossing.windowEndIso,
        trains: [crossing],
      });
      continue;
    }

    const lastEndMs = Date.parse(last.endIso);
    if (startMs <= lastEndMs + MERGE_GAP_MS) {
      if (endMs > lastEndMs) {
        last.endIso = crossing.windowEndIso;
      }
      last.trains.push(crossing);
    } else {
      merged.push({
        startIso: crossing.windowStartIso,
        endIso: crossing.windowEndIso,
        trains: [crossing],
      });
    }
  }

  return merged;
}

/**
 * Builds alternating OPEN / CLOSED segments across [now, now + horizonHours] for the Safe Crossing Timeline Bar.
 */
export function buildTimeline(
  mergedWindows: MergedClosureWindow[],
  now: Date,
  horizonHours = 6
): TimelineSegment[] {
  const startMs = now.getTime();
  const endMs = startMs + horizonHours * 60 * MIN_MS;
  const segments: TimelineSegment[] = [];

  let cursorMs = startMs;

  for (const win of mergedWindows) {
    const winStartMs = Date.parse(win.startIso);
    const winEndMs = Date.parse(win.endIso);

    if (winEndMs <= startMs) continue;
    if (winStartMs >= endMs) break;

    const clampedStart = Math.max(winStartMs, cursorMs);
    const clampedEnd = Math.min(winEndMs, endMs);

    if (clampedStart > cursorMs) {
      segments.push({
        type: 'OPEN',
        startIso: new Date(cursorMs).toISOString(),
        endIso: new Date(clampedStart).toISOString(),
        durationMinutes: Math.max(1, Math.round((clampedStart - cursorMs) / MIN_MS)),
        trains: [],
      });
    }

    if (clampedEnd > clampedStart) {
      segments.push({
        type: 'CLOSED',
        startIso: new Date(clampedStart).toISOString(),
        endIso: new Date(clampedEnd).toISOString(),
        durationMinutes: Math.max(1, Math.round((clampedEnd - clampedStart) / MIN_MS)),
        trains: win.trains,
      });
      cursorMs = clampedEnd;
    }
  }

  if (cursorMs < endMs) {
    segments.push({
      type: 'OPEN',
      startIso: new Date(cursorMs).toISOString(),
      endIso: new Date(endMs).toISOString(),
      durationMinutes: Math.max(1, Math.round((endMs - cursorMs) / MIN_MS)),
      trains: [],
    });
  }

  return segments;
}
