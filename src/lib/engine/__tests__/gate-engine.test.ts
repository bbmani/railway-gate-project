import { describe, expect, it } from 'vitest';
import { GATES } from '@/data/gates';
import hsraScheduleJson from '@/data/hsra-schedule.json';
import type {
  GateReport,
  LiveTrainStatus,
  TrafficSnapshot,
  TrainSchedule,
  WeatherSnapshot,
} from '@/types/gate';
import {
  buildTimeline,
  computeTrainCrossings,
  doesTrainCrossGate,
  mergeClosureWindows,
} from '../crossing-windows';
import { fuseGateSignals } from '../gate-fusion';
import { generateCommuteVerdict } from '../verdict';
import { haversineMeters } from '../time';
import {
  estimateTravelToGate,
  evaluateCanIMakeIt,
  getAlternateDetours,
  HOSUR_ORIGIN_PRESETS,
} from '../commute-eta';
import { getActiveRushWindow, planCrossingSlot } from '../trip-planner';
import {
  describeWeatherCode,
  getGateLandmark,
  getGateName,
  TRANSLATIONS,
} from '../../i18n/translations';

const lc104 = GATES[0];
const schedules = hsraScheduleJson as TrainSchedule[];

describe('Gate Crossing Windows & Directional Offsets', () => {
  it('includes terminating/originating Bengaluru MEMUs for north-side LC 104', () => {
    const yprHsra = schedules.find((t) => t.trainNumber === '66595')!;
    const hsraYpr = schedules.find((t) => t.trainNumber === '66596')!;

    expect(doesTrainCrossGate(yprHsra, lc104)).toBe(true);
    expect(doesTrainCrossGate(hsraYpr, lc104)).toBe(true);

    // A south-side gate should NOT be crossed by a Yesvantpur-Hosur terminating MEMU
    const southGate = { ...lc104, sideOfStation: 'south' as const };
    expect(doesTrainCrossGate(yprHsra, southGate)).toBe(false);
    expect(doesTrainCrossGate(hsraYpr, southGate)).toBe(false);
  });

  it('computes southbound crossing BEFORE HSRA arrival and northbound AFTER HSRA departure', () => {
    // Saturday 2026-12-05 10:00 IST
    const now = new Date('2026-12-05T10:00:00+05:30');
    const { todayCrossings } = computeTrainCrossings(lc104, schedules, {}, now);

    // 20641 Vande Bharat southbound: arrives HSRA 15:05 -> crosses LC 104 3m before = 15:02
    const vbSouth = todayCrossings.find((t) => t.trainNumber === '20641')!;
    expect(vbSouth.estimatedCrossingIso).toBe(
      new Date('2026-12-05T15:02:00+05:30').toISOString()
    );

    // 20642 Vande Bharat northbound: departs HSRA 12:05 -> crosses LC 104 3m after = 12:08
    const vbNorth = todayCrossings.find((t) => t.trainNumber === '20642')!;
    expect(vbNorth.estimatedCrossingIso).toBe(
      new Date('2026-12-05T12:08:00+05:30').toISOString()
    );
  });

  it('merges overlapping single-line evening crossings (16378 + 17235 at ~18:05)', () => {
    const now = new Date('2026-12-05T17:00:00+05:30');
    const { allCrossings } = computeTrainCrossings(lc104, schedules, {}, now);
    const merged = mergeClosureWindows(allCrossings);

    const eveningBlock = merged.find((w) =>
      w.trains.some((t) => t.trainNumber === '16378')
    );
    expect(eveningBlock).toBeDefined();
    expect(eveningBlock!.trains.map((t) => t.trainNumber).sort()).toEqual([
      '16378',
      '17235',
    ]);
  });

  it('handles IST midnight rollover for late-night 6h lookahead', () => {
    const lateNight = new Date('2026-12-05T23:30:00+05:30');
    const { allCrossings } = computeTrainCrossings(lc104, schedules, {}, lateNight);
    const merged = mergeClosureWindows(allCrossings);
    const timeline = buildTimeline(merged, lateNight, 6);

    // Should include early morning Dec 6 trains (e.g. 16231 at 03:35)
    const closedSegments = timeline.filter((s) => s.type === 'CLOSED');
    expect(closedSegments.length).toBeGreaterThanOrEqual(2);
    expect(
      closedSegments.some((s) => s.trains.some((t) => t.trainNumber === '16231'))
    ).toBe(true);
  });
});

describe('4-Signal Gate Status Fusion Engine', () => {
  const clearTraffic: TrafficSnapshot = {
    gateId: lc104.id,
    currentSpeedKmh: 30,
    freeFlowSpeedKmh: 34,
    currentTravelTimeSec: 45,
    freeFlowTravelTimeSec: 40,
    congestionRatio: 0.88,
    roadClosure: false,
    confidence: 0.95,
    provider: 'tomtom',
    fetchedAt: '2026-12-05T10:00:00+05:30',
    expiresAt: '2026-12-05T10:03:00+05:30',
  };

  it('reports OPEN when outside any train window and traffic is flowing', () => {
    const now = new Date('2026-12-05T10:30:00+05:30');
    const { allCrossings } = computeTrainCrossings(lc104, schedules, {}, now);
    const merged = mergeClosureWindows(allCrossings);

    const fusion = fuseGateSignals({
      mergedWindows: merged,
      allCrossings,
      reports: [],
      traffic: clearTraffic,
      now,
    });

    expect(fusion.state).toBe('OPEN');
    expect(fusion.confidence).toBe('HIGH');
    expect(fusion.nextTrain?.trainNumber).toBe('20642');
  });

  it('reports CLOSING_SOON within 15 minutes of Vande Bharat closure window', () => {
    // 20642 crosses at 12:08 -> closure starts at 12:00 -> at 11:50 it is 10m away
    const now = new Date('2026-12-05T11:50:00+05:30');
    const { allCrossings } = computeTrainCrossings(lc104, schedules, {}, now);
    const merged = mergeClosureWindows(allCrossings);

    const fusion = fuseGateSignals({
      mergedWindows: merged,
      allCrossings,
      reports: [],
      traffic: clearTraffic,
      now,
    });

    expect(fusion.state).toBe('CLOSING_SOON');
    expect(fusion.minutesUntilChange).toBe(10);
  });

  it('reports CLOSED with HIGH confidence during a live-tracked train window', () => {
    // 20642 delayed by 10m -> crosses at 12:18 -> window 12:10..12:22
    const now = new Date('2026-12-05T12:15:00+05:30');
    const liveMap: Record<string, LiveTrainStatus> = {
      '20642:2026-12-05': {
        trainNumber: '20642',
        serviceDate: '2026-12-05',
        delayMinutes: 10,
        liveArrivalIso: null,
        liveDepartureIso: null,
        currentLocation: 'Approaching HSRA',
        statusText: 'Running 10 min late',
        isCancelled: false,
        provider: 'rapidapi',
        fetchedAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + 300_000).toISOString(),
      },
    };
    const { allCrossings } = computeTrainCrossings(lc104, schedules, liveMap, now);
    const merged = mergeClosureWindows(allCrossings);

    const fusion = fuseGateSignals({
      mergedWindows: merged,
      allCrossings,
      reports: [],
      traffic: clearTraffic,
      now,
    });

    expect(fusion.state).toBe('CLOSED');
    expect(fusion.confidence).toBe('HIGH');
    expect(fusion.primarySource).toBe('live_rail');
  });

  it('detects freight/unscheduled closure via TomTom traffic stall proxy', () => {
    const now = new Date('2026-12-05T10:30:00+05:30');
    const { allCrossings } = computeTrainCrossings(lc104, schedules, {}, now);
    const merged = mergeClosureWindows(allCrossings);

    const stalledTraffic: TrafficSnapshot = {
      ...clearTraffic,
      currentSpeedKmh: 6,
      freeFlowSpeedKmh: 34,
      currentTravelTimeSec: 180,
      freeFlowTravelTimeSec: 40,
      congestionRatio: 0.18,
    };

    const fusion = fuseGateSignals({
      mergedWindows: merged,
      allCrossings,
      reports: [],
      traffic: stalledTraffic,
      now,
    });

    expect(fusion.state).toBe('CLOSED');
    expect(fusion.primarySource).toBe('traffic_stall');
  });

  it('gives precedence to verified near-gate commuter OPEN report even during trailing buffer', () => {
    // 20642 window is 12:00..12:12 -> at 12:10 commuter near gate reports OPEN
    const now = new Date('2026-12-05T12:10:00+05:30');
    const { allCrossings } = computeTrainCrossings(lc104, schedules, {}, now);
    const merged = mergeClosureWindows(allCrossings);

    const report: GateReport = {
      id: 'rep-1',
      gateId: lc104.id,
      reportedStatus: 'OPEN',
      reasonTag: 'just_opened',
      nearGate: true,
      distanceMeters: 120,
      trustWeight: 2.0,
      createdAt: new Date('2026-12-05T12:09:30+05:30').toISOString(),
      expiresAt: new Date('2026-12-05T12:24:30+05:30').toISOString(),
    };

    const fusion = fuseGateSignals({
      mergedWindows: merged,
      allCrossings,
      reports: [report],
      traffic: clearTraffic,
      now,
    });

    expect(fusion.state).toBe('OPEN');
    expect(fusion.primarySource).toBe('commuter');
    expect(fusion.confidence).toBe('HIGH');
  });

  it('flags multi-train back-to-back trap during evening stacked crossing (16378 + 17235)', () => {
    const now = new Date('2026-12-05T18:02:00+05:30');
    const { allCrossings } = computeTrainCrossings(lc104, schedules, {}, now);
    const merged = mergeClosureWindows(allCrossings);

    const fusion = fuseGateSignals({
      mergedWindows: merged,
      allCrossings,
      reports: [],
      traffic: clearTraffic,
      now,
    });

    expect(fusion.state).toBe('CLOSED');
    expect(fusion.multiTrainTrap).not.toBeNull();
    expect(fusion.multiTrainTrap!.isActive).toBe(true);
    expect(fusion.multiTrainTrap!.trainCount).toBeGreaterThanOrEqual(2);

    const verdict = generateCommuteVerdict({
      fusion,
      traffic: clearTraffic,
      weather: null,
    });
    expect(verdict.level).toBe('WAIT');
    expect(verdict.headlineEn.toLowerCase()).toContain('back-to-back');
  });

  it('estimates post-reopening queue clearance when traffic stays slow right after closure ends', () => {
    // 20642 closure window ends at 12:12 -> check at 12:15 with slow post-gate traffic
    const now = new Date('2026-12-05T12:15:00+05:30');
    const { allCrossings } = computeTrainCrossings(lc104, schedules, {}, now);
    const merged = mergeClosureWindows(allCrossings);

    const slowTraffic: TrafficSnapshot = {
      ...clearTraffic,
      currentSpeedKmh: 14,
      freeFlowSpeedKmh: 34,
      congestionRatio: 0.41,
      currentTravelTimeSec: 95,
      freeFlowTravelTimeSec: 40,
    };

    const fusion = fuseGateSignals({
      mergedWindows: merged,
      allCrossings,
      reports: [],
      traffic: slowTraffic,
      now,
    });

    expect(fusion.state).toBe('OPEN');
    expect(fusion.queueClearance).not.toBeNull();
    expect(fusion.queueClearance!.estimatedMinutes).toBeGreaterThanOrEqual(3);

    const verdict = generateCommuteVerdict({
      fusion,
      traffic: slowTraffic,
      weather: null,
    });
    expect(verdict.level).toBe('CAUTION');
    expect(verdict.headlineEn.toLowerCase()).toContain('backlog');
  });
});

describe('Commute Verdict & Geo Helpers', () => {
  it('generates bilingual verdict with rain note when rain is active', () => {
    const now = new Date('2026-12-05T10:30:00+05:30');
    const { allCrossings } = computeTrainCrossings(lc104, schedules, {}, now);
    const merged = mergeClosureWindows(allCrossings);
    const fusion = fuseGateSignals({
      mergedWindows: merged,
      allCrossings,
      reports: [],
      traffic: null,
      now,
    });

    const rainyWeather: WeatherSnapshot = {
      locationKey: 'hosur',
      temperatureC: 24,
      apparentTempC: 25,
      humidityPct: 86,
      windSpeedKmh: 12,
      weatherCode: 61,
      precipitationMm: 1.4,
      hourlyForecast: [],
      fetchedAt: now.toISOString(),
      expiresAt: now.toISOString(),
    };

    const verdict = generateCommuteVerdict({
      fusion,
      traffic: null,
      weather: rainyWeather,
    });

    expect(verdict.level).toBe('GO');
    expect(verdict.rainNoteEn).toContain('Rain in Hosur');
    expect(verdict.rainNoteTa).toContain('மழை');
  });

  it('computes accurate distance from Sishya School LC 104 to Hosur station (~1.25 km)', () => {
    const dist = haversineMeters(12.7263, 77.8145, 12.7184, 77.8229);
    expect(dist).toBeGreaterThan(1000);
    expect(dist).toBeLessThan(1500);
  });

  it('evaluates personalized ETA verdict and recommends detour during long closures', () => {
    const now = new Date('2026-12-05T11:50:00+05:30'); // 10m before 20642 closure
    const { allCrossings } = computeTrainCrossings(lc104, schedules, {}, now);
    const merged = mergeClosureWindows(allCrossings);
    const fusion = fuseGateSignals({
      mergedWindows: merged,
      allCrossings,
      reports: [],
      traffic: null,
      now,
    });

    const sipcot = HOSUR_ORIGIN_PRESETS.find((p) => p.id === 'sipcot-1')!;
    const travel = estimateTravelToGate({
      originLat: sipcot.lat,
      originLng: sipcot.lng,
      gate: lc104,
      traffic: null,
    });
    expect(travel.etaMinutes).toBeGreaterThan(0);

    const makeIt = evaluateCanIMakeIt({
      etaMinutes: 4,
      distanceKm: 1.5,
      fusion,
    });
    expect(makeIt.status).toBe('MAKE_IT');

    const tooLate = evaluateCanIMakeIt({
      etaMinutes: 13,
      distanceKm: 4.5,
      fusion,
    });
    expect(tooLate.status).toBe('WAIT_OR_DETOUR');

    // During active back-to-back evening closure, Ring Rd ROB detour should be flagged recommended
    const evening = new Date('2026-12-05T18:00:00+05:30');
    const eveningCrossings = computeTrainCrossings(lc104, schedules, {}, evening);
    const eveningMerged = mergeClosureWindows(eveningCrossings.allCrossings);
    const eveningFusion = fuseGateSignals({
      mergedWindows: eveningMerged,
      allCrossings: eveningCrossings.allCrossings,
      reports: [],
      traffic: null,
      now: evening,
    });
    const detours = getAlternateDetours(lc104, eveningFusion);
    expect(detours.some((d) => d.recommended)).toBe(true);
  });

  it('plans future crossing slots and detects school/SIPCOT double-impact windows', () => {
    const now = new Date('2026-12-05T10:00:00+05:30'); // Saturday

    // 18:05 hits back-to-back evening trains + SIPCOT shift rush
    const conflictPlan = planCrossingSlot({
      gate: lc104,
      schedules,
      targetDayOffset: 0,
      targetClockHHMM: '18:05',
      now,
    });
    expect(conflictPlan.status).toBe('CONFLICT');
    expect(conflictPlan.doubleImpact).toBe(true);
    expect(conflictPlan.recommendedBeforeIso).not.toBeNull();
    expect(conflictPlan.recommendedAfterIso).not.toBeNull();

    // 10:30 has no train and no rush
    const clearPlan = planCrossingSlot({
      gate: lc104,
      schedules,
      targetDayOffset: 0,
      targetClockHHMM: '10:30',
      now,
    });
    expect(clearPlan.status).toBe('CLEAR');
    expect(clearPlan.doubleImpact).toBe(false);

    // Sunday has no school rush
    const sundayMorning = new Date('2026-12-06T08:15:00+05:30');
    expect(getActiveRushWindow(sundayMorning)).toBeNull();
  });

  it('provides full Kannada (kn) and Telugu (te) localization across UI, weather, verdicts, and gates', () => {
    expect(TRANSLATIONS.kn.gateStates.OPEN).toBeTruthy();
    expect(TRANSLATIONS.te.gateStates.CLOSED).toBeTruthy();
    expect(describeWeatherCode(61, 'kn')).not.toBe(describeWeatherCode(61, 'en'));
    expect(describeWeatherCode(61, 'te')).not.toBe(describeWeatherCode(61, 'en'));
    expect(getGateName(lc104, 'kn')).toContain('ಗೇಟ್');
    expect(getGateName(lc104, 'te')).toContain('గేట్');
    expect(getGateLandmark(lc104, 'kn')).toContain('ಹೊಸೂರು');
    expect(getGateLandmark(lc104, 'te')).toContain('హోసూరు');

    const now = new Date('2026-12-05T10:30:00+05:30');
    const { allCrossings } = computeTrainCrossings(lc104, schedules, {}, now);
    const merged = mergeClosureWindows(allCrossings);
    const fusion = fuseGateSignals({
      mergedWindows: merged,
      allCrossings,
      reports: [],
      traffic: null,
      now,
    });
    const verdict = generateCommuteVerdict({ fusion, traffic: null, weather: null });
    expect(fusion.sourceBadgeKn.length).toBeGreaterThan(5);
    expect(fusion.sourceBadgeTe.length).toBeGreaterThan(5);
    expect(verdict.headlineKn.length).toBeGreaterThan(5);
    expect(verdict.headlineTe.length).toBeGreaterThan(5);
  });
});
