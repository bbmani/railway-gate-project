import type {
  ComputedTrainCrossing,
  GateConfig,
  TrainSchedule,
} from '@/types/gate';
import { computeTrainCrossings, mergeClosureWindows } from './crossing-windows';
import {
  formatIstClock,
  getIstDateInfo,
  istTimeToDate,
  shiftIstServiceDate,
} from './time';

export interface RushWindowInfo {
  id: 'school_morning' | 'school_afternoon' | 'sipcot_evening';
  startMin: number; // minutes from midnight IST
  endMin: number;
  labelEn: string;
  labelTa: string;
  noteEn: string;
  noteTa: string;
}

export const HOSUR_RUSH_WINDOWS: RushWindowInfo[] = [
  {
    id: 'school_morning',
    startMin: 7 * 60 + 45,
    endMin: 8 * 60 + 45,
    labelEn: 'Sishya School Morning Rush',
    labelTa: 'சிஷ்யா பள்ளி காலை நெரிசல்',
    noteEn: 'Heavy school bus & parent drop-off traffic right beside LC 104.',
    noteTa: 'LC 104 அருகே பள்ளி வாகனங்கள் & பெற்றோர் போக்குவரத்து அதிகம்.',
  },
  {
    id: 'school_afternoon',
    startMin: 14 * 60 + 45,
    endMin: 16 * 60 + 15,
    labelEn: 'Sishya School Pickup Rush',
    labelTa: 'சிஷ்யா பள்ளி மதிய நெரிசல்',
    noteEn: 'Afternoon pickup queues slow down Thally Rd clearance after gate opens.',
    noteTa: 'பள்ளி விடும் நேரம் — கேட் திறந்த பின் வரிசை மெதுவாக நகரும்.',
  },
  {
    id: 'sipcot_evening',
    startMin: 17 * 60 + 30,
    endMin: 19 * 60,
    labelEn: 'SIPCOT / Evening Shift Rush',
    labelTa: 'சிப்காட் / மாலை ஷிப்ட் நெரிசல்',
    noteEn: 'Peak two-wheeler & factory shift traffic across Hosur crossings.',
    noteTa: 'தொழிற்சாலை ஷிப்ட் மாற்றம் — இருசக்கர வாகன நெரிசல் அதிகம்.',
  },
];

export interface TripPlanResult {
  status: 'CLEAR' | 'CLOSE_CALL' | 'CONFLICT';
  targetIso: string;
  doubleImpact: boolean;
  rushWindow: RushWindowInfo | null;
  conflictingTrains: ComputedTrainCrossing[];
  recommendedBeforeIso: string | null;
  recommendedAfterIso: string | null;
  headlineEn: string;
  headlineTa: string;
  detailEn: string;
  detailTa: string;
}

const MIN_MS = 60 * 1000;

export function getActiveRushWindow(date: Date): RushWindowInfo | null {
  const { isoWeekday } = getIstDateInfo(date);
  // Sunday (7) has no school / regular shift rush
  if (isoWeekday === 7) return null;

  const istText = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);

  const [hh, mm] = istText.split(':').map(Number);
  const mins = hh * 60 + mm;

  return (
    HOSUR_RUSH_WINDOWS.find((w) => mins >= w.startMin && mins <= w.endMin) ??
    null
  );
}

export function planCrossingSlot(params: {
  gate: GateConfig;
  schedules: TrainSchedule[];
  targetDayOffset: 0 | 1;
  targetClockHHMM: string;
  now: Date;
}): TripPlanResult {
  const { gate, schedules, targetDayOffset, targetClockHHMM, now } = params;
  const { serviceDate: todayDate } = getIstDateInfo(now);
  const { serviceDate: targetDate } = shiftIstServiceDate(
    todayDate,
    targetDayOffset
  );

  const targetDateObj = istTimeToDate(targetDate, targetClockHHMM);
  const targetMs = targetDateObj.getTime();
  const rushWindow = getActiveRushWindow(targetDateObj);

  const { allCrossings } = computeTrainCrossings(
    gate,
    schedules,
    {},
    targetDateObj
  );
  const merged = mergeClosureWindows(allCrossings);

  // Direct hit inside a predicted closure window
  const directConflict = merged.find(
    (w) => Date.parse(w.startIso) <= targetMs && targetMs <= Date.parse(w.endIso)
  );

  if (directConflict) {
    const beforeMs = Date.parse(directConflict.startIso) - 5 * MIN_MS;
    const afterMs = Date.parse(directConflict.endIso) + 2 * MIN_MS;
    const recommendedBeforeIso = new Date(beforeMs).toISOString();
    const recommendedAfterIso = new Date(afterMs).toISOString();
    const isMulti = directConflict.trains.length >= 2;

    return {
      status: 'CONFLICT',
      targetIso: targetDateObj.toISOString(),
      doubleImpact: Boolean(rushWindow),
      rushWindow,
      conflictingTrains: directConflict.trains,
      recommendedBeforeIso,
      recommendedAfterIso,
      headlineEn: rushWindow
        ? `Double impact: Train closure + ${rushWindow.labelEn}`
        : isMulti
          ? `Avoid ${formatIstClock(targetDateObj.toISOString())} — ${directConflict.trains.length} back-to-back trains`
          : `Gate likely closed at ${formatIstClock(targetDateObj.toISOString())}`,
      headlineTa: rushWindow
        ? `இரட்டை நெரிசல்: ரயில் மூடல் + ${rushWindow.labelTa}`
        : `${formatIstClock(targetDateObj.toISOString())} மணிக்கு கேட் மூடியிருக்க வாய்ப்பு`,
      detailEn: `Best safe slots: cross before ${formatIstClock(recommendedBeforeIso)} or after ${formatIstClock(recommendedAfterIso)}.`,
      detailTa: `பாதுகாப்பான நேரம்: ${formatIstClock(recommendedBeforeIso)} முன் அல்லது ${formatIstClock(recommendedAfterIso)} பின் கடக்கவும்.`,
    };
  }

  // Close call: within 8 minutes before a closure starts
  const nearbyUpcoming = merged.find((w) => {
    const diffMin = (Date.parse(w.startIso) - targetMs) / MIN_MS;
    return diffMin > 0 && diffMin <= 8;
  });

  if (nearbyUpcoming) {
    const beforeMs = Date.parse(nearbyUpcoming.startIso) - 10 * MIN_MS;
    const afterMs = Date.parse(nearbyUpcoming.endIso) + 2 * MIN_MS;
    return {
      status: 'CLOSE_CALL',
      targetIso: targetDateObj.toISOString(),
      doubleImpact: Boolean(rushWindow),
      rushWindow,
      conflictingTrains: nearbyUpcoming.trains,
      recommendedBeforeIso: new Date(beforeMs).toISOString(),
      recommendedAfterIso: new Date(afterMs).toISOString(),
      headlineEn: `Tight timing — closes at ${formatIstClock(nearbyUpcoming.startIso)}`,
      headlineTa: `நேரம் குறைவு — ${formatIstClock(nearbyUpcoming.startIso)} மணிக்கு மூடப்படும்`,
      detailEn: `Leave ~5 min earlier (by ${formatIstClock(new Date(beforeMs).toISOString())}) to avoid getting caught.`,
      detailTa: `சிக்கிக்கொள்ளாமல் இருக்க ~5 நிமிடம் முன்னதாக (${formatIstClock(new Date(beforeMs).toISOString())}) புறப்படவும்.`,
    };
  }

  const nextAfter = merged.find((w) => Date.parse(w.startIso) > targetMs) ?? null;
  const minsBuffer = nextAfter
    ? Math.round((Date.parse(nextAfter.startIso) - targetMs) / MIN_MS)
    : null;

  return {
    status: 'CLEAR',
    targetIso: targetDateObj.toISOString(),
    doubleImpact: false,
    rushWindow,
    conflictingTrains: [],
    recommendedBeforeIso: null,
    recommendedAfterIso: null,
    headlineEn: rushWindow
      ? `No train at ${formatIstClock(targetDateObj.toISOString())}, but ${rushWindow.labelEn}`
      : `Great slot — gate expected OPEN at ${formatIstClock(targetDateObj.toISOString())}`,
    headlineTa: rushWindow
      ? `ரயில் இல்லை, ஆனால் ${rushWindow.labelTa}`
      : `சிறந்த நேரம் — ${formatIstClock(targetDateObj.toISOString())} மணிக்கு கேட் திறந்திருக்கும்`,
    detailEn: minsBuffer
      ? `Clear for ~${minsBuffer} min before the next predicted closure at ${formatIstClock(nextAfter!.startIso)}.`
      : 'No scheduled train closures immediately following this time.',
    detailTa: minsBuffer
      ? `அடுத்த கேட் மூடல் (${formatIstClock(nextAfter!.startIso)}) வரை ~${minsBuffer} நிமிடம் தடையின்றி கடக்கலாம்.`
      : 'இதைத் தொடர்ந்து உடனடி ரயில் மூடல் இல்லை.',
  };
}
