import type {
  ComputedTrainCrossing,
  FusionResult,
  GateReport,
  MergedClosureWindow,
  MultiTrainTrapInfo,
  QueueClearanceInfo,
  TrafficSnapshot,
} from '@/types/gate';

const MIN_MS = 60 * 1000;
const CLOSING_SOON_MINUTES = 15;
const MULTI_TRAIN_LOOKAHEAD_MIN = 60;
const POST_CLOSURE_BACKLOG_WINDOW_MIN = 15;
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

function detectMultiTrainTrap(
  activeClosure: MergedClosureWindow | null,
  nextClosure: MergedClosureWindow | null,
  nowMs: number
): MultiTrainTrapInfo | null {
  if (activeClosure && activeClosure.trains.length >= 2) {
    const durationMinutes = Math.max(
      1,
      Math.round((Date.parse(activeClosure.endIso) - Date.parse(activeClosure.startIso)) / MIN_MS)
    );
    return {
      trainCount: activeClosure.trains.length,
      durationMinutes,
      windowStartIso: activeClosure.startIso,
      windowEndIso: activeClosure.endIso,
      isActive: true,
    };
  }

  if (nextClosure && nextClosure.trains.length >= 2) {
    const minsAway = (Date.parse(nextClosure.startIso) - nowMs) / MIN_MS;
    if (minsAway <= MULTI_TRAIN_LOOKAHEAD_MIN) {
      const durationMinutes = Math.max(
        1,
        Math.round((Date.parse(nextClosure.endIso) - Date.parse(nextClosure.startIso)) / MIN_MS)
      );
      return {
        trainCount: nextClosure.trains.length,
        durationMinutes,
        windowStartIso: nextClosure.startIso,
        windowEndIso: nextClosure.endIso,
        isActive: false,
      };
    }
  }

  return null;
}

function detectQueueClearance(params: {
  state: 'OPEN' | 'CLOSING_SOON' | 'CLOSED';
  mergedWindows: MergedClosureWindow[];
  reports: GateReport[];
  traffic: TrafficSnapshot | null;
  nowMs: number;
}): QueueClearanceInfo | null {
  const { state, mergedWindows, reports, traffic, nowMs } = params;
  if (state !== 'OPEN') return null;

  const recentEndedClosure = [...mergedWindows]
    .reverse()
    .find((w) => {
      const endMs = Date.parse(w.endIso);
      return endMs <= nowMs && nowMs - endMs <= POST_CLOSURE_BACKLOG_WINDOW_MIN * MIN_MS;
    });

  const justOpenedReport = reports.find(
    (r) =>
      r.reportedStatus === 'OPEN' &&
      r.reasonTag === 'just_opened' &&
      nowMs - Date.parse(r.createdAt) <= 10 * MIN_MS
  );

  const longQueueReport = reports.find(
    (r) => r.reasonTag === 'long_queue' && Date.parse(r.expiresAt) > nowMs
  );

  const liveTraffic = traffic?.provider === 'tomtom' ? traffic : null;
  const isTrafficSlow = liveTraffic !== null && liveTraffic.congestionRatio < 0.72;

  if ((recentEndedClosure || justOpenedReport) && isTrafficSlow && liveTraffic) {
    const minsSinceReopen = recentEndedClosure
      ? Math.max(0, (nowMs - Date.parse(recentEndedClosure.endIso)) / MIN_MS)
      : Math.max(0, (nowMs - Date.parse(justOpenedReport!.createdAt)) / MIN_MS);
    const closureSpanMin = recentEndedClosure
      ? Math.max(
          8,
          Math.round(
            (Date.parse(recentEndedClosure.endIso) -
              Date.parse(recentEndedClosure.startIso)) /
              MIN_MS
          )
        )
      : 10;
    const severityFactor = Math.max(0.25, 1 - liveTraffic.congestionRatio);
    const rawEst = Math.round(closureSpanMin * severityFactor - minsSinceReopen * 0.45);
    const estimatedMinutes = Math.min(12, Math.max(3, rawEst));

    return {
      estimatedMinutes,
      reasonEn: `Gate recently reopened — Thally Rd traffic is at ${Math.round(liveTraffic.currentSpeedKmh)} km/h clearing the backlog.`,
      reasonTa: `கேட் சமீபத்தில் திறந்தது — தளி ரோடு வரிசை ${Math.round(liveTraffic.currentSpeedKmh)} கி.மீ/மணி வேகத்தில் மெதுவாக நகர்கிறது.`,
      reasonKn: `ಗೇಟ್ ಈಗಷ್ಟೇ ತೆರೆದಿದೆ — ತಳಿ ರಸ್ತೆ ಟ್ರಾಫಿಕ್ ${Math.round(liveTraffic.currentSpeedKmh)} ಕಿ.ಮೀ/ಗಂ ವೇಗದಲ್ಲಿ ನಿಧಾನವಾಗಿ ಸಾಗುತ್ತಿದೆ.`,
      reasonTe: `గేట్ ఇప్పుడే తెరిచారు — తళి రోడ్ ట్రాఫిక్ ${Math.round(liveTraffic.currentSpeedKmh)} కి.మీ/గం వేగంతో నెమ్మదిగా కదులుతోంది.`,
    };
  }

  if (longQueueReport) {
    return {
      estimatedMinutes: 6,
      reasonEn: 'Commuter reported a long vehicle queue near the gate.',
      reasonTa: 'கேட் அருகே நீண்ட வாகன வரிசை உள்ளதாக பயணி தகவல்.',
      reasonKn: 'ಗೇಟ್ ಬಳಿ ದೊಡ್ಡ ವಾಹನಗಳ ಸಾಲು ಇದೆ ಎಂದು ಪ್ರಯಾಣಿಕರ ವರದಿ.',
      reasonTe: 'గేట్ దగ్గర పొడవైన వాహనాల క్యూ ఉందని ప్రయాణికుల రిపోర్ట్.',
    };
  }

  return null;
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

  const multiTrainTrap = detectMultiTrainTrap(activeClosure, nextClosure, nowMs);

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
    const minsLabelKn =
      crowd.latestMinutesAgo === 0
        ? 'ಈಗಷ್ಟೇ'
        : `${crowd.latestMinutesAgo} ನಿಮಿ. ಹಿಂದೆ`;
    const minsLabelTe =
      crowd.latestMinutesAgo === 0
        ? 'ఇప్పుడే'
        : `${crowd.latestMinutesAgo} నిమి. క్రితం`;

    const nearTagEn = crowd.hasNearGateReport ? 'Verified near gate' : 'Commuter report';
    const nearTagTa = crowd.hasNearGateReport
      ? 'கேட் அருகிலிருந்து உறுதி'
      : 'பயணி தகவல்';
    const nearTagKn = crowd.hasNearGateReport
      ? 'ಗೇಟ್ ಬಳಿ ದೃಢೀಕೃತ'
      : 'ಪ್ರಯಾಣಿಕರ ವರದಿ';
    const nearTagTe = crowd.hasNearGateReport
      ? 'గేట్ దగ్గర నిర్ధారణ'
      : 'ప్రయాణికుల రిపోర్ట్';

    return {
      state: crowd.status,
      confidence: crowd.hasNearGateReport ? 'HIGH' : 'MEDIUM',
      primarySource: 'commuter',
      sourceBadgeEn: `${nearTagEn} · ${minsLabelEn}`,
      sourceBadgeTa: `${nearTagTa} · ${minsLabelTa}`,
      sourceBadgeKn: `${nearTagKn} · ${minsLabelKn}`,
      sourceBadgeTe: `${nearTagTe} · ${minsLabelTe}`,
      expectedChangeIso:
        crowd.status === 'CLOSED'
          ? activeClosure?.endIso ?? null
          : nextClosure?.startIso ?? null,
      minutesUntilChange:
        crowd.status === 'CLOSED' ? minutesToActiveReopen : minutesToNextClosure,
      activeClosure,
      nextClosure,
      nextTrain,
      multiTrainTrap,
      queueClearance: detectQueueClearance({
        state: crowd.status,
        mergedWindows,
        reports,
        traffic,
        nowMs,
      }),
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
      sourceBadgeKn: hasLive
        ? 'ನೇರ ರೈಲು ಟ್ರ್ಯಾಕಿಂಗ್'
        : 'ಹೊಸೂರು ರೈಲು ವೇಳಾಪಟ್ಟಿ ಅಂದಾಜು',
      sourceBadgeTe: hasLive
        ? 'లైవ్ రైలు ట్రాకింగ్'
        : 'హోసూరు రైలు షెడ్యూల్ అంచనా',
      expectedChangeIso: activeClosure.endIso,
      minutesUntilChange: minutesToActiveReopen,
      activeClosure,
      nextClosure,
      nextTrain,
      multiTrainTrap,
      queueClearance: null,
    };
  }

  // Priority 3: Unexpected Traffic Stall Across Gate (Freight/Shunting Proxy)
  if (isTrafficStalled(traffic)) {
    return {
      state: 'CLOSED',
      confidence: 'MEDIUM',
      primarySource: 'traffic_stall',
      sourceBadgeEn: 'Traffic stalled across gate (possible freight/closure)',
      sourceBadgeTa: 'கேட் அருகே கடும் நெரிசல் (சரக்கு ரயில் / கேட் மூடப்பட்டிருக்கலாம்)',
      sourceBadgeKn: 'ಗೇಟ್ ಬಳಿ ವಾಹನ ನಿಂತಿದೆ (ಗೂಡ್ಸ್ ರೈಲು / ಗೇಟ್ ಮುಚ್ಚಿರಬಹುದು)',
      sourceBadgeTe: 'గేట్ దగ్గర ట్రాఫిక్ ఆగిపోయింది (గూడ్స్ రైలు / గేట్ మూసి ఉండవచ్చు)',
      expectedChangeIso: null,
      minutesUntilChange: null,
      activeClosure: null,
      nextClosure,
      nextTrain,
      multiTrainTrap,
      queueClearance: null,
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
      sourceBadgeKn: hasLive
        ? `ರೈಲು ಸಮೀಪಿಸುತ್ತಿದೆ · ~${minutesToNextClosure} ನಿಮಿ. ನಲ್ಲಿ ಮುಚ್ಚಲಿದೆ`
        : `ನಿಗದಿತ ರೈಲು · ~${minutesToNextClosure} ನಿಮಿ. ನಲ್ಲಿ ಮುಚ್ಚಲಿದೆ`,
      sourceBadgeTe: hasLive
        ? `రైలు సమీపిస్తోంది · ~${minutesToNextClosure} నిమి. లో మూసివేయబడుతుంది`
        : `షెడ్యూల్ రైలు · ~${minutesToNextClosure} నిమి. లో మూసివేయబడుతుంది`,
      expectedChangeIso: nextClosure.startIso,
      minutesUntilChange: minutesToNextClosure,
      activeClosure: null,
      nextClosure,
      nextTrain,
      multiTrainTrap,
      queueClearance: null,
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
    sourceBadgeKn: hasLiveTraffic
      ? 'ರೈಲು ಇಲ್ಲ · ಟ್ರಾಫಿಕ್ ಸುಗಮವಾಗಿ ಸಾಗುತ್ತಿದೆ'
      : 'ರೈಲು ಇಲ್ಲ · ವೇಳಾಪಟ್ಟಿ ಅಂದಾಜು',
    sourceBadgeTe: hasLiveTraffic
      ? 'రైలు లేదు · ట్రాఫిక్ సాఫీగా సాగుతోంది'
      : 'రైలు లేదు · షెడ్యూల్ అంచనా',
    expectedChangeIso: nextClosure?.startIso ?? null,
    minutesUntilChange: minutesToNextClosure,
    activeClosure: null,
    nextClosure,
    nextTrain,
    multiTrainTrap,
    queueClearance: detectQueueClearance({
      state: 'OPEN',
      mergedWindows,
      reports,
      traffic,
      nowMs,
    }),
  };
}
