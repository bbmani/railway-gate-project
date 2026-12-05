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
  labelKn: string;
  labelTe: string;
  noteEn: string;
  noteTa: string;
  noteKn: string;
  noteTe: string;
}

export const HOSUR_RUSH_WINDOWS: RushWindowInfo[] = [
  {
    id: 'school_morning',
    startMin: 7 * 60 + 45,
    endMin: 8 * 60 + 45,
    labelEn: 'Sishya School Morning Rush',
    labelTa: 'சிஷ்யா பள்ளி காலை நெரிசல்',
    labelKn: 'ಶಿಷ್ಯ ಶಾಲೆ ಬೆಳಗಿನ ದಟ್ಟಣೆ',
    labelTe: 'శిష్య స్కూల్ ఉదయం రద్దీ',
    noteEn: 'Heavy school bus & parent drop-off traffic right beside LC 104.',
    noteTa: 'LC 104 அருகே பள்ளி வாகனங்கள் & பெற்றோர் போக்குவரத்து அதிகம்.',
    noteKn: 'LC 104 ಪಕ್ಕದಲ್ಲೇ ಶಾಲಾ ಬಸ್ ಮತ್ತು ಪೋಷಕರ ವಾಹನ ದಟ್ಟಣೆ ಹೆಚ್ಚು.',
    noteTe: 'LC 104 పక్కనే స్కూల్ బస్సులు & తల్లిదండ్రుల వాహనాల రద్దీ ఎక్కువ.',
  },
  {
    id: 'school_afternoon',
    startMin: 14 * 60 + 45,
    endMin: 16 * 60 + 15,
    labelEn: 'Sishya School Pickup Rush',
    labelTa: 'சிஷ்யா பள்ளி மதிய நெரிசல்',
    labelKn: 'ಶಿಷ್ಯ ಶಾಲೆ ಮಧ್ಯಾಹ್ನ ದಟ್ಟಣೆ',
    labelTe: 'శిష్య స్కూల్ మధ్యాహ్నం రద్దీ',
    noteEn: 'Afternoon pickup queues slow down Thally Rd clearance after gate opens.',
    noteTa: 'பள்ளி விடும் நேரம் — கேட் திறந்த பின் வரிசை மெதுவாக நகரும்.',
    noteKn: 'ಶಾಲೆ ಬಿಡುವ ಸಮಯ — ಗೇಟ್ ತೆರೆದ ನಂತರ ಟ್ರಾಫಿಕ್ ನಿಧಾನವಾಗಿ ಕರಗುತ್ತದೆ.',
    noteTe: 'స్కూల్ వదిలే సమయం — గేట్ తెరిచిన తర్వాత క్యూ నెమ్మదిగా కదులుతుంది.',
  },
  {
    id: 'sipcot_evening',
    startMin: 17 * 60 + 30,
    endMin: 19 * 60,
    labelEn: 'SIPCOT / Evening Shift Rush',
    labelTa: 'சிப்காட் / மாலை ஷிப்ட் நெரிசல்',
    labelKn: 'ಸಿಪ್ಕಾಟ್ / ಸಂಜೆ ಶಿಫ್ಟ್ ದಟ್ಟಣೆ',
    labelTe: 'సిప్కాట్ / సాయంత్రం షిఫ్ట్ రద్దీ',
    noteEn: 'Peak two-wheeler & factory shift traffic across Hosur crossings.',
    noteTa: 'தொழிற்சாலை ஷிப்ட் மாற்றம் — இருசக்கர வாகன நெரிசல் அதிகம்.',
    noteKn: 'ಕಾರ್ಖಾನೆ ಶಿಫ್ಟ್ ಸಮಯ — ದ್ವಿಚಕ್ರ ವಾಹನಗಳ ದಟ್ಟಣೆ ಹೆಚ್ಚು.',
    noteTe: 'ఫ్యాక్టరీ షిఫ్ట్ సమయం — ద్విచక్ర వాహనాల రద్దీ ఎక్కువగా ఉంటుంది.',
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
  headlineKn: string;
  headlineTe: string;
  detailEn: string;
  detailTa: string;
  detailKn: string;
  detailTe: string;
}

const MIN_MS = 60 * 1000;

export function getActiveRushWindow(date: Date): RushWindowInfo | null {
  const { isoWeekday } = getIstDateInfo(date);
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
  const targetClock = formatIstClock(targetDateObj.toISOString());
  const rushWindow = getActiveRushWindow(targetDateObj);

  const { allCrossings } = computeTrainCrossings(
    gate,
    schedules,
    {},
    targetDateObj
  );
  const merged = mergeClosureWindows(allCrossings);

  const directConflict = merged.find(
    (w) => Date.parse(w.startIso) <= targetMs && targetMs <= Date.parse(w.endIso)
  );

  if (directConflict) {
    const beforeMs = Date.parse(directConflict.startIso) - 5 * MIN_MS;
    const afterMs = Date.parse(directConflict.endIso) + 2 * MIN_MS;
    const recommendedBeforeIso = new Date(beforeMs).toISOString();
    const recommendedAfterIso = new Date(afterMs).toISOString();
    const beforeClock = formatIstClock(recommendedBeforeIso);
    const afterClock = formatIstClock(recommendedAfterIso);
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
          ? `Avoid ${targetClock} — ${directConflict.trains.length} back-to-back trains`
          : `Gate likely closed at ${targetClock}`,
      headlineTa: rushWindow
        ? `இரட்டை நெரிசல்: ரயில் மூடல் + ${rushWindow.labelTa}`
        : `${targetClock} மணிக்கு கேட் மூடியிருக்க வாய்ப்பு`,
      headlineKn: rushWindow
        ? `ದ್ವಿಗುಣ ದಟ್ಟಣೆ: ರೈಲು ಮುಚ್ಚುವಿಕೆ + ${rushWindow.labelKn}`
        : `${targetClock} ಕ್ಕೆ ಗೇಟ್ ಮುಚ್ಚಿರುವ ಸಾಧ್ಯತೆ ಇದೆ`,
      headlineTe: rushWindow
        ? `డబుల్ రద్దీ: రైలు మూసివేత + ${rushWindow.labelTe}`
        : `${targetClock} కు గేట్ మూసి ఉండే అవకాశం ఉంది`,
      detailEn: `Best safe slots: cross before ${beforeClock} or after ${afterClock}.`,
      detailTa: `பாதுகாப்பான நேரம்: ${beforeClock} முன் அல்லது ${afterClock} பின் கடக்கவும்.`,
      detailKn: `ಸುರಕ್ಷಿತ ಸಮಯ: ${beforeClock} ಕ್ಕೂ ಮೊದಲು ಅಥವಾ ${afterClock} ನಂತರ ದಾಟಿ.`,
      detailTe: `సురక్షిత సమయం: ${beforeClock} ముందు లేదా ${afterClock} తర్వాత దాటండి.`,
    };
  }

  const nearbyUpcoming = merged.find((w) => {
    const diffMin = (Date.parse(w.startIso) - targetMs) / MIN_MS;
    return diffMin > 0 && diffMin <= 8;
  });

  if (nearbyUpcoming) {
    const beforeMs = Date.parse(nearbyUpcoming.startIso) - 10 * MIN_MS;
    const afterMs = Date.parse(nearbyUpcoming.endIso) + 2 * MIN_MS;
    const startClock = formatIstClock(nearbyUpcoming.startIso);
    const beforeClock = formatIstClock(new Date(beforeMs).toISOString());

    return {
      status: 'CLOSE_CALL',
      targetIso: targetDateObj.toISOString(),
      doubleImpact: Boolean(rushWindow),
      rushWindow,
      conflictingTrains: nearbyUpcoming.trains,
      recommendedBeforeIso: new Date(beforeMs).toISOString(),
      recommendedAfterIso: new Date(afterMs).toISOString(),
      headlineEn: `Tight timing — closes at ${startClock}`,
      headlineTa: `நேரம் குறைவு — ${startClock} மணிக்கு மூடப்படும்`,
      headlineKn: `ಕಡಿಮೆ ಸಮಯ — ${startClock} ಕ್ಕೆ ಗೇಟ್ ಮುಚ್ಚಲಿದೆ`,
      headlineTe: `తక్కువ సమయం — ${startClock} కు గేట్ మూసివేయబడుతుంది`,
      detailEn: `Leave ~5 min earlier (by ${beforeClock}) to avoid getting caught.`,
      detailTa: `சிக்கிக்கொள்ளாமல் இருக்க ~5 நிமிடம் முன்னதாக (${beforeClock}) புறப்படவும்.`,
      detailKn: `ಸಿಲುಕಿಕೊಳ್ಳದಿರಲು ~5 ನಿಮಿಷ ಮುಂಚಿತವಾಗಿ (${beforeClock}) ಹೊರಡಿ.`,
      detailTe: `చిక్కుకోకుండా ~5 నిమిషాలు ముందుగా (${beforeClock}) బయలుదేరండి.`,
    };
  }

  const nextAfter = merged.find((w) => Date.parse(w.startIso) > targetMs) ?? null;
  const minsBuffer = nextAfter
    ? Math.round((Date.parse(nextAfter.startIso) - targetMs) / MIN_MS)
    : null;
  const nextClock = nextAfter ? formatIstClock(nextAfter.startIso) : null;

  return {
    status: 'CLEAR',
    targetIso: targetDateObj.toISOString(),
    doubleImpact: false,
    rushWindow,
    conflictingTrains: [],
    recommendedBeforeIso: null,
    recommendedAfterIso: null,
    headlineEn: rushWindow
      ? `No train at ${targetClock}, but ${rushWindow.labelEn}`
      : `Great slot — gate expected OPEN at ${targetClock}`,
    headlineTa: rushWindow
      ? `ரயில் இல்லை, ஆனால் ${rushWindow.labelTa}`
      : `சிறந்த நேரம் — ${targetClock} மணிக்கு கேட் திறந்திருக்கும்`,
    headlineKn: rushWindow
      ? `ರೈಲು ಇಲ್ಲ, ಆದರೆ ${rushWindow.labelKn}`
      : `ಉತ್ತಮ ಸಮಯ — ${targetClock} ಕ್ಕೆ ಗೇಟ್ ತೆರೆದಿರುವ ಸಾಧ್ಯತೆ`,
    headlineTe: rushWindow
      ? `రైలు లేదు, కానీ ${rushWindow.labelTe}`
      : `మంచి సమయం — ${targetClock} కు గేట్ తెరిచి ఉంటుంది`,
    detailEn:
      minsBuffer && nextClock
        ? `Clear for ~${minsBuffer} min before the next predicted closure at ${nextClock}.`
        : 'No scheduled train closures immediately following this time.',
    detailTa:
      minsBuffer && nextClock
        ? `அடுத்த கேட் மூடல் (${nextClock}) வரை ~${minsBuffer} நிமிடம் தடையின்றி கடக்கலாம்.`
        : 'இதைத் தொடர்ந்து உடனடி ரயில் மூடல் இல்லை.',
    detailKn:
      minsBuffer && nextClock
        ? `ಮುಂದಿನ ಮುಚ್ಚುವಿಕೆ (${nextClock}) ವರೆಗೆ ~${minsBuffer} ನಿಮಿಷ ಮುಕ್ತವಾಗಿ ದಾಟಬಹುದು.`
        : 'ಇದರ ನಂತರ ತಕ್ಷಣ ಯಾವುದೇ ರೈಲು ಮುಚ್ಚುವಿಕೆ ಇಲ್ಲ.',
    detailTe:
      minsBuffer && nextClock
        ? `తదుపరి మూసివేత (${nextClock}) వరకు ~${minsBuffer} నిమిషాలు సులభంగా దాటవచ్చు.`
        : 'దీని తర్వాత వెంటనే ఎలాంటి రైలు మూసివేత లేదు.',
  };
}
