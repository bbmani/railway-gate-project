import type {
  ComputedTrainCrossing,
  FusionResult,
  GateReport,
  MergedClosureWindow,
  TrafficSnapshot,
} from '@/types/gate';

const MIN_MS = 60 * 1000;
const CLOSING_SOON_MINUTES = 15;
const TRAFFIC_STALL_SPEED_RATIO = 0.3;
const TRAFFIC_STALL_TRAVEL_MULTIPLIER = 2.5;

interface CrowdConsensus {
  status: 'OPEN' | 'CLOSED';
  hasNearGateReport: boolean;
  latestMinutesAgo: number;
  reportCount: number;
}

/**
 * Evaluates active commuter reports (already filtered to non-expired <= 15m).
 * Uses recency-weighted trust scores so near-gate and fresher reports win ties.
 */
function evaluateCrowdConsensus(
  reports: GateReport[],
  nowMs: number
): CrowdConsensus | null {
  const valid = reports.filter((r) => Date.parse(r.expiresAt) > nowMs);
  if (valid.length === 0) return null;

  let openScore = 0;
  let closedScore = 0;
  let openNearGate = false;
  let closedNearGate = false;
  let latestOpenMs = 0;
  let latestClosedMs = 0;

  for (const r of valid) {
    const createdMs = Date.parse(r.createdAt);
    const ageMin = Math.max(0, (nowMs - createdMs) / MIN_MS);
    // Linear recency decay from 1.0 (fresh) to 0.35 (at 15m old)
    const decay = Math.max(0.35, 1 - (ageMin / 15) * 0.65);
    const weighted = r.trustWeight * decay;

    if (r.reportedStatus === 'OPEN') {
      openScore += weighted;
      if (r.nearGate) openNearGate = true;
      latestOpenMs = Math.max(latestOpenMs, createdMs);
    } else {
      closedScore += weighted;
      if (r.nearGate) closedNearGate = true;
      latestClosedMs = Math.max(latestClosedMs, createdMs);
    }
  }

  const latestReportMs = Math.max(latestOpenMs, latestClosedMs);
  const latestAgeMin = Math.max(0, Math.round((nowMs - latestReportMs) / MIN_MS));

  // Decide winning status; require either total score >= 1.5 or a fresh (<5m) uncontested report
  const isClosedWinner =
    closedScore > openScore ||
    (closedScore === openScore && latestClosedMs >= latestOpenMs);

  const winnerScore = isClosedWinner ? closedScore : openScore;
  const loserScore = isClosedWinner ? openScore : closedScore;

  const isStrongEnough =
    winnerScore >= 1.5 || (loserScore === 0 && latestAgeMin <= 5);

  if (!isStrongEnough) return null;

  return {
    status: isClosedWinner ? 'CLOSED' : 'OPEN',
    hasNearGateReport: isClosedWinner ? closedNearGate : openNearGate,
    latestMinutesAgo: latestAgeMin,
    reportCount: valid.length,
  };
}

function isTrafficStalled(traffic: TrafficSnapshot | null): boolean {
  if (!traffic || traffic.provider !== 'tomtom') return false;
  if (traffic.roadClosure) return true;
  const travelMultiplier =
    traffic.freeFlowTravelTimeSec > 0
      ? traffic.currentTravelTimeSec / traffic.freeFlowTravelTimeSec
      : 1;
  return (
    traffic.congestionRatio < TRAFFIC_STALL_SPEED_RATIO &&
    travelMultiplier >= TRAFFIC_STALL_TRAVEL_MULTIPLIER
  );
}

/**
 * 4-Signal Gate Status Fusion Engine:
 * 1. Commuter consensus (highest precedence — detects freight trains & early openings)
 * 2. Active merged train closure window (live rail or curated HSRA schedule)
 * 3. TomTom traffic stall proxy (unexpected slowdown across LC 104)
 * 4. Upcoming train within 15 minutes (CLOSING_SOON)
 * 5. Clear (OPEN)
 */
export function fuseGateSignals(params: {
  mergedWindows: MergedClosureWindow[];
  allCrossings: ComputedTrainCrossing[];
  reports: GateReport[];
  traffic: TrafficSnapshot | null;
  now: Date;
}): FusionResult {
  const { mergedWindows, allCrossings, reports, traffic, now } = params;
  const nowMs = now.getTime();

  const activeClosure =
    mergedWindows.find(
      (w) => Date.parse(w.startIso) <= nowMs && nowMs <= Date.parse(w.endIso)
    ) ?? null;

  const nextClosure =
    mergedWindows.find((w) => Date.parse(w.startIso) > nowMs) ?? null;

  const nextTrain =
    allCrossings.find(
      (c) => !c.isCancelled && Date.parse(c.estimatedCrossingIso) >= nowMs
    ) ?? null;

  const minutesToNextClosure = nextClosure
    ? Math.max(0, Math.round((Date.parse(nextClosure.startIso) - nowMs) / MIN_MS))
    : null;

  const minutesToActiveReopen = activeClosure
    ? Math.max(1, Math.round((Date.parse(activeClosure.endIso) - nowMs) / MIN_MS))
    : null;

  // Priority 1: Crowdsourced Commuter Consensus
  const crowd = evaluateCrowdConsensus(reports, nowMs);
  if (crowd) {
    const minsLabelEn =
      crowd.latestMinutesAgo === 0 ? 'just now' : `${crowd.latestMinutesAgo}m ago`;
    const minsLabelTa =
      crowd.latestMinutesAgo === 0
        ? 'இப்போதுதான்'
        : `${crowd.latestMinutesAgo} நிமி. முன்`;

    const nearTagEn = crowd.hasNearGateReport ? 'Verified near gate' : 'Commuter report';
    const nearTagTa = crowd.hasNearGateReport
      ? 'கேட் அருகிலிருந்து உறுதி'
      : 'பயணி தகவல்';

    return {
      state: crowd.status,
      confidence: crowd.hasNearGateReport ? 'HIGH' : 'MEDIUM',
      primarySource: 'commuter',
      sourceBadgeEn: `${nearTagEn} · ${minsLabelEn}`,
      sourceBadgeTa: `${nearTagTa} · ${minsLabelTa}`,
      expectedChangeIso:
        crowd.status === 'CLOSED'
          ? activeClosure?.endIso ?? null
          : nextClosure?.startIso ?? null,
      minutesUntilChange:
        crowd.status === 'CLOSED' ? minutesToActiveReopen : minutesToNextClosure,
      activeClosure,
      nextClosure,
      nextTrain,
    };
  }

  // Priority 2: Active Merged Train Closure Window
  if (activeClosure) {
    const hasLive = activeClosure.trains.some((t) => t.isLive);
    return {
      state: 'CLOSED',
      confidence: hasLive ? 'HIGH' : 'MEDIUM',
      primarySource: hasLive ? 'live_rail' : 'schedule',
      sourceBadgeEn: hasLive
        ? 'Live train tracking'
        : 'Estimated from HSRA schedule',
      sourceBadgeTa: hasLive
        ? 'நேரடி ரயில் நிலவரம்'
        : 'ஓசூர் ரயில் அட்டவணை கணிப்பு',
      expectedChangeIso: activeClosure.endIso,
      minutesUntilChange: minutesToActiveReopen,
      activeClosure,
      nextClosure,
      nextTrain,
    };
  }

  // Priority 3: Unexpected Traffic Stall Across LC 104 (Freight/Shunting Proxy)
  if (isTrafficStalled(traffic)) {
    return {
      state: 'CLOSED',
      confidence: 'MEDIUM',
      primarySource: 'traffic_stall',
      sourceBadgeEn: 'Traffic stalled across gate (possible freight/closure)',
      sourceBadgeTa: 'கேட் அருகே கடும் நெரிசல் (சரக்கு ரயில் / கேட் மூடப்பட்டிருக்கலாம்)',
      expectedChangeIso: null,
      minutesUntilChange: null,
      activeClosure: null,
      nextClosure,
      nextTrain,
    };
  }

  // Priority 4: Closing Soon (<= 15 minutes to next train closure window)
  if (
    nextClosure &&
    minutesToNextClosure !== null &&
    minutesToNextClosure <= CLOSING_SOON_MINUTES
  ) {
    const hasLive = nextClosure.trains.some((t) => t.isLive);
    return {
      state: 'CLOSING_SOON',
      confidence: hasLive ? 'HIGH' : 'MEDIUM',
      primarySource: hasLive ? 'live_rail' : 'schedule',
      sourceBadgeEn: hasLive
        ? `Live train approaching · closes in ~${minutesToNextClosure}m`
        : `Scheduled train · closes in ~${minutesToNextClosure}m`,
      sourceBadgeTa: hasLive
        ? `நேரடி ரயில் நெருங்குகிறது · ~${minutesToNextClosure} நிமிடத்தில் மூடப்படும்`
        : `அட்டவணை ரயில் · ~${minutesToNextClosure} நிமிடத்தில் மூடப்படும்`,
      expectedChangeIso: nextClosure.startIso,
      minutesUntilChange: minutesToNextClosure,
      activeClosure: null,
      nextClosure,
      nextTrain,
    };
  }

  // Priority 5: Clear / Likely Open
  const hasLiveTraffic = traffic?.provider === 'tomtom';
  return {
    state: 'OPEN',
    confidence: hasLiveTraffic ? 'HIGH' : 'MEDIUM',
    primarySource: 'clear',
    sourceBadgeEn: hasLiveTraffic
      ? 'No train window · Live traffic flowing'
      : 'No train in window · Schedule estimate',
    sourceBadgeTa: hasLiveTraffic
      ? 'தற்போது ரயில் இல்லை · போக்குவரத்து சீராக உள்ளது'
      : 'தற்போது ரயில் இல்லை · அட்டவணை கணிப்பு',
    expectedChangeIso: nextClosure?.startIso ?? null,
    minutesUntilChange: minutesToNextClosure,
    activeClosure: null,
    nextClosure,
    nextTrain,
  };
}
