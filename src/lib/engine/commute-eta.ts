import type { FusionResult, GateConfig, TrafficSnapshot } from '@/types/gate';
import { formatIstClock, haversineMeters } from './time';

export interface OriginPreset {
  id: string;
  labelEn: string;
  labelTa: string;
  labelKn: string;
  labelTe: string;
  lat: number;
  lng: number;
}

export const HOSUR_ORIGIN_PRESETS: OriginPreset[] = [
  {
    id: 'bus-stand',
    labelEn: 'Hosur Bus Stand',
    labelTa: 'ஓசூர் பேருந்து நிலையம்',
    labelKn: 'ಹೊಸೂರು ಬಸ್ ನಿಲ್ದಾಣ',
    labelTe: 'హోసూరు బస్ స్టాండ్',
    lat: 12.7366,
    lng: 77.826,
  },
  {
    id: 'sipcot-1',
    labelEn: 'SIPCOT Phase 1',
    labelTa: 'சிப்காட் பேஸ் 1',
    labelKn: 'ಸಿಪ್ಕಾಟ್ ಫೇಸ್ 1',
    labelTe: 'సిప్కాట్ ఫేజ్ 1',
    lat: 12.7525,
    lng: 77.8048,
  },
  {
    id: 'mathigiri',
    labelEn: 'Mathigiri',
    labelTa: 'மத்திகிரி',
    labelKn: 'ಮತ್ತಿಗಿರಿ',
    labelTe: 'మత్తిగిరి',
    lat: 12.7072,
    lng: 77.7985,
  },
  {
    id: 'bagalur-rd',
    labelEn: 'Bagalur Rd',
    labelTa: 'பாகலூர் ரோடு',
    labelKn: 'ಬಾಗಲೂರು ರಸ್ತೆ',
    labelTe: 'బాగలూరు రోడ్',
    lat: 12.742,
    lng: 77.8345,
  },
];

export interface MakeItAssessment {
  status: 'MAKE_IT' | 'TIGHT' | 'WAIT_OR_DETOUR';
  etaMinutes: number;
  distanceKm: number;
  marginMinutes: number | null;
  headlineEn: string;
  headlineTa: string;
  headlineKn: string;
  headlineTe: string;
  detailEn: string;
  detailTa: string;
  detailKn: string;
  detailTe: string;
}

export interface DetourOption {
  id: string;
  nameEn: string;
  nameTa: string;
  nameKn: string;
  nameTe: string;
  noteEn: string;
  noteTa: string;
  noteKn: string;
  noteTe: string;
  extraMinutes: number;
  recommended: boolean;
  mapsUrl: string;
}

/**
 * Estimates city driving/two-wheeler ETA to the gate using road-factor adjusted distance
 * and current TomTom corridor speed (clamped to realistic Hosur urban speeds).
 */
export function estimateTravelToGate(params: {
  originLat: number;
  originLng: number;
  gate: GateConfig;
  traffic: TrafficSnapshot | null;
}): { distanceKm: number; etaMinutes: number } {
  const straightMeters = haversineMeters(
    params.originLat,
    params.originLng,
    params.gate.lat,
    params.gate.lng
  );
  const roadKm = Math.max(0.2, (straightMeters * 1.28) / 1000);

  const liveSpeed =
    params.traffic?.provider === 'tomtom' && params.traffic.currentSpeedKmh > 0
      ? params.traffic.currentSpeedKmh
      : 24;
  const effectiveSpeedKmh = Math.min(34, Math.max(14, liveSpeed * 0.65 + 10));
  const etaMinutes = Math.max(1, Math.round((roadKm / effectiveSpeedKmh) * 60));

  return {
    distanceKm: Math.round(roadKm * 10) / 10,
    etaMinutes,
  };
}

/**
 * Compares the commuter's travel ETA to the gate's live state & countdown.
 */
export function evaluateCanIMakeIt(params: {
  etaMinutes: number;
  distanceKm: number;
  fusion: FusionResult;
}): MakeItAssessment {
  const { etaMinutes, distanceKm, fusion } = params;

  if (fusion.state === 'CLOSED') {
    const reopenIn = fusion.minutesUntilChange;
    if (reopenIn === null) {
      return {
        status: 'WAIT_OR_DETOUR',
        etaMinutes,
        distanceKm,
        marginMinutes: null,
        headlineEn: 'Gate closed (no passenger reopen ETA)',
        headlineTa: 'கேட் மூடியுள்ளது (திறக்கும் நேரம் உறுதியில்லை)',
        headlineKn: 'ಗೇಟ್ ಮುಚ್ಚಿದೆ (ತೆರೆಯುವ ಸಮಯ ಖಚಿತವಿಲ್ಲ)',
        headlineTe: 'గేట్ మూసి ఉంది (తెరిచే సమయం ఖచ్చితంగా తెలియదు)',
        detailEn:
          'Likely a goods/freight train or heavy stall. Consider taking an overbridge detour.',
        detailTa:
          'சரக்கு ரயில் அல்லது நெரிசலாக இருக்கலாம். மாற்று மேம்பாலப் பாதையை பயன்படுத்தலாம்.',
        detailKn:
          'ಗೂಡ್ಸ್ ರೈಲು ಅಥವಾ ಭಾರಿ ಜಾಮ್ ಇರಬಹುದು. ಮೇಲ್ಸೇತುವೆ ಪರ್ಯಾಯ ಮಾರ್ಗ ಬಳಸಿ.',
        detailTe:
          'గూడ్స్ రైలు లేదా భారీ జామ్ ఉండవచ్చు. ఓవర్‌బ్రిడ్జ్ ప్రత్యామ్నాయ మార్గాన్ని ఎంచుకోండి.',
      };
    }

    const waitAtGate = reopenIn - etaMinutes;
    if (waitAtGate <= 1) {
      const reopenClock = fusion.expectedChangeIso
        ? formatIstClock(fusion.expectedChangeIso)
        : '';
      return {
        status: 'MAKE_IT',
        etaMinutes,
        distanceKm,
        marginMinutes: Math.abs(waitAtGate),
        headlineEn: 'Should reopen right as you arrive',
        headlineTa: 'நீங்கள் சேரும் நேரத்தில் கேட் திறந்துவிடும்',
        headlineKn: 'ನೀವು ತಲುಪುವ ವೇಳೆಗೆ ಗೇಟ್ ತೆರೆಯುವ ಸಾಧ್ಯತೆ ಇದೆ',
        headlineTe: 'మీరు చేరుకునే సమయానికి గేట్ తెరుచుకునే అవకాశం ఉంది',
        detailEn: `Your ~${etaMinutes}m drive matches the ~${reopenIn}m reopen window (~${reopenClock}). Expect brief post-opening traffic.`,
        detailTa: `உங்கள் ~${etaMinutes} நிமி. பயணம் திறக்கும் நேரத்துடன் (~${reopenIn} நிமி.) ஒத்துப்போகிறது.`,
        detailKn: `ನಿಮ್ಮ ~${etaMinutes} ನಿಮಿ. ಪ್ರಯಾಣವು ತೆರೆಯುವ ಸಮಯಕ್ಕೆ (~${reopenIn} ನಿಮಿ.) ಸರಿಯಾಗಿದೆ.`,
        detailTe: `మీ ~${etaMinutes} నిమి. ప్రయాణం గేట్ తెరిచే సమయానికి (~${reopenIn} నిమి.) సరిపోతుంది.`,
      };
    }

    return {
      status: 'WAIT_OR_DETOUR',
      etaMinutes,
      distanceKm,
      marginMinutes: -waitAtGate,
      headlineEn: `You'll wait ~${waitAtGate} min at the gate`,
      headlineTa: `கேட்டில் ~${waitAtGate} நிமிடம் காத்திருக்க நேரிடும்`,
      headlineKn: `ಗೇಟ್ ಬಳಿ ~${waitAtGate} ನಿಮಿಷ ಕಾಯಬೇಕಾಗಬಹುದು`,
      headlineTe: `గేట్ దగ్గర ~${waitAtGate} నిమిషాలు ఆగాల్సి రావచ్చు`,
      detailEn: `You reach in ~${etaMinutes}m, but gate stays shut for ~${reopenIn}m. Leave ${waitAtGate}m later or take a detour.`,
      detailTa: `~${etaMinutes} நிமி. இல் சேர்வீர்கள்; கேட் ~${reopenIn} நிமி. மூடியிருக்கும். சற்று தாமதமாக புறப்படலாம்.`,
      detailKn: `ನೀವು ~${etaMinutes} ನಿಮಿ. ನಲ್ಲಿ ತಲುಪುತ್ತೀರಿ; ಗೇಟ್ ~${reopenIn} ನಿಮಿ. ಮುಚ್ಚಿರುತ್ತದೆ. ${waitAtGate} ನಿಮಿ. ತಡವಾಗಿ ಹೊರಡಿ ಅಥವಾ ಪರ್ಯಾಯ ಮಾರ್ಗ ಬಳಸಿ.`,
      detailTe: `మీరు ~${etaMinutes} నిమి. లో చేరుతారు; గేట్ ~${reopenIn} నిమి. మూసి ఉంటుంది. ${waitAtGate} నిమి. తర్వాత బయలుదేరండి లేదా ప్రత్యామ్నాయ మార్గం తీసుకోండి.`,
    };
  }

  // OPEN or CLOSING_SOON
  const minsToClose = fusion.minutesUntilChange;
  if (minsToClose === null) {
    return {
      status: 'MAKE_IT',
      etaMinutes,
      distanceKm,
      marginMinutes: null,
      headlineEn: `Clear crossing — ~${etaMinutes} min drive`,
      headlineTa: `தடையற்ற பாதை — ~${etaMinutes} நிமி. பயணம்`,
      headlineKn: `ಮುಕ್ತ ಮಾರ್ಗ — ~${etaMinutes} ನಿಮಿ. ಪ್ರಯಾಣ`,
      headlineTe: `అడ్డంకి లేని మార్గం — ~${etaMinutes} నిమి. ప్రయాణం`,
      detailEn: 'No upcoming scheduled train closures in this window.',
      detailTa: 'இந்த நேரத்தில் எந்த ரயில் மூடலும் இல்லை.',
      detailKn: 'ಈ ಅವಧಿಯಲ್ಲಿ ಯಾವುದೇ ರೈಲು ಗೇಟ್ ಮುಚ್ಚುವಿಕೆ ಇಲ್ಲ.',
      detailTe: 'ఈ సమయంలో ఎలాంటి రైలు గేట్ మూసివేత లేదు.',
    };
  }

  const margin = minsToClose - etaMinutes;
  if (margin >= 5) {
    return {
      status: 'MAKE_IT',
      etaMinutes,
      distanceKm,
      marginMinutes: margin,
      headlineEn: `You'll make it with ~${margin} min to spare`,
      headlineTa: `~${margin} நிமி. முன்பாகவே எளிதில் கடக்கலாம்`,
      headlineKn: `~${margin} ನಿಮಿ. ಮುಂಚಿತವಾಗಿಯೇ ಸುಲಭವಾಗಿ ದಾಟಬಹುದು`,
      headlineTe: `~${margin} నిమి. ముందుగానే సులభంగా దాటవచ్చు`,
      detailEn: `Drive is ~${etaMinutes}m and gate closes in ~${minsToClose}m. Leave now for a smooth crossing.`,
      detailTa: `பயணம் ~${etaMinutes} நிமி., கேட் மூட ~${minsToClose} நிமி. உள்ளது. இப்போதே புறப்படலாம்.`,
      detailKn: `ಪ್ರಯಾಣ ~${etaMinutes} ನಿಮಿ., ಗೇಟ್ ಮುಚ್ಚಲು ~${minsToClose} ನಿಮಿ. ಇದೆ. ಈಗಲೇ ಹೊರಡಬಹುದು.`,
      detailTe: `ప్రయాణం ~${etaMinutes} నిమి., గేట్ మూయడానికి ~${minsToClose} నిమి. ఉంది. ఇప్పుడే బయలుదేరండి.`,
    };
  }

  if (margin >= 1) {
    return {
      status: 'TIGHT',
      etaMinutes,
      distanceKm,
      marginMinutes: margin,
      headlineEn: `Tight call — only ~${margin} min buffer`,
      headlineTa: `நேரம் குறைவு — ~${margin} நிமி. மட்டுமே இடைவெளி`,
      headlineKn: `ಕಡಿಮೆ ಸಮಯ — ~${margin} ನಿಮಿ. ಮಾತ್ರ ಅಂತರವಿದೆ`,
      headlineTe: `తక్కువ సమయం — ~${margin} నిమి. మాత్రమే గ్యాప్ ఉంది`,
      detailEn: `Your ~${etaMinutes}m drive cuts close to the ~${minsToClose}m closure. A red light could catch you at the barrier.`,
      detailTa: `~${etaMinutes} நிமி. பயணம் மூடும் நேரத்திற்கு (~${minsToClose} நிமி.) மிக அருகில் உள்ளது.`,
      detailKn: `ನಿಮ್ಮ ~${etaMinutes} ನಿಮಿ. ಪ್ರಯಾಣವು ಮುಚ್ಚುವ ಸಮಯಕ್ಕೆ (~${minsToClose} ನಿಮಿ.) ಬಹಳ ಹತ್ತಿರದಲ್ಲಿದೆ.`,
      detailTe: `మీ ~${etaMinutes} నిమి. ప్రయాణం గేట్ మూసే సమయానికి (~${minsToClose} నిమి.) చాలా దగ్గరగా ఉంది.`,
    };
  }

  const missedBy = Math.abs(margin);
  const reopenClock = fusion.nextClosure
    ? formatIstClock(fusion.nextClosure.endIso)
    : null;

  return {
    status: 'WAIT_OR_DETOUR',
    etaMinutes,
    distanceKm,
    marginMinutes: margin,
    headlineEn: `Gate closes ~${missedBy === 0 ? 'just as' : `${missedBy}m before`} you reach`,
    headlineTa: 'நீங்கள் சேரும் முன்பே கேட் மூடிவிடும்',
    headlineKn: 'ನೀವು ತಲುಪುವ ಮೊದಲೇ ಗೇಟ್ ಮುಚ್ಚಲಿದೆ',
    headlineTe: 'మీరు చేరుకునే లోపే గేట్ మూసివేయబడుతుంది',
    detailEn: reopenClock
      ? `Don't rush — wait until ~${reopenClock} or use a nearby railway overbridge detour.`
      : 'Don’t rush — hold off briefly or take an alternate crossing.',
    detailTa: reopenClock
      ? `அவசரப்பட வேண்டாம் — ~${reopenClock} வரை காத்திருக்கவும் அல்லது மாற்று பாதையில் செல்லவும்.`
      : 'அவசரப்பட வேண்டாம் — மாற்று பாதையை பயன்படுத்தலாம்.',
    detailKn: reopenClock
      ? `ಅವಸರ ಬೇಡ — ~${reopenClock} ವರೆಗೆ ಕಾಯಿರಿ ಅಥವಾ ಮೇಲ್ಸೇತುವೆ ಪರ್ಯಾಯ ಮಾರ್ಗ ಬಳಸಿ.`
      : 'ಅವಸರ ಬೇಡ — ಪರ್ಯಾಯ ಮಾರ್ಗ ಬಳಸಿ.',
    detailTe: reopenClock
      ? `తొందరపడకండి — ~${reopenClock} వరకు ఆగండి లేదా ప్రత్యామ్నాయ ఓవర్‌బ్రిడ్జ్ మార్గం తీసుకోండి.`
      : 'తొందరపడకండి — ప్రత్యామ్నాయ మార్గాన్ని ఎంచుకోండి.',
  };
}

/**
 * Curated free Google Maps detour links around Hosur HSRA corridor,
 * dynamically recommending detour vs. wait based on estimated gate wait + backlog.
 */
export function getAlternateDetours(
  gate: GateConfig,
  fusion: FusionResult
): DetourOption[] {
  const estimatedGatePenaltyMin =
    fusion.state === 'CLOSED'
      ? (fusion.minutesUntilChange ?? 15) + 4
      : fusion.queueClearance
        ? fusion.queueClearance.estimatedMinutes
        : fusion.multiTrainTrap && fusion.state === 'CLOSING_SOON'
          ? fusion.multiTrainTrap.durationMinutes
          : 0;

  const bagalurRobExtra = 9;
  const nh44BypassExtra = 12;

  return [
    {
      id: 'ring-road-rob',
      nameEn: 'Ring Road / Bagalur Rd Overbridge (ROB)',
      nameTa: 'ரிங் ரோடு / பாகலூர் ரோடு மேம்பாலம் (ROB)',
      nameKn: 'ರಿಂಗ್ ರೋಡ್ / ಬಾಗಲೂರು ರಸ್ತೆ ಮೇಲ್ಸೇತುವೆ (ROB)',
      nameTe: 'రింగ్ రోడ్ / బాగలూరు రోడ్ ఓవర్‌బ్రిడ్జ్ (ROB)',
      noteEn: 'Zero railway crossings · best for SIPCOT & Bengaluru side',
      noteTa: 'ரயில்வே கேட் இல்லை · சிப்காட் & பெங்களூரு செல்ல சிறந்தது',
      noteKn: 'ರೈಲ್ವೆ ಗೇಟ್ ಇಲ್ಲ · ಸಿಪ್ಕಾಟ್ ಮತ್ತು ಬೆಂಗಳೂರು ಕಡೆಗೆ ಉತ್ತಮ',
      noteTe: 'రైల్వే గేట్ లేదు · సిప్కాట్ & బెంగళూరు వైపు ఉత్తమం',
      extraMinutes: bagalurRobExtra,
      recommended: estimatedGatePenaltyMin >= bagalurRobExtra,
      mapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${gate.lat},${gate.lng}&waypoints=12.7396,77.8294&travelmode=driving`,
    },
    {
      id: 'nh44-town-bypass',
      nameEn: 'Hosur Town / NH-44 Flyover Bypass',
      nameTa: 'ஓசூர் டவுன் / NH-44 மேம்பால மாற்றுப்பாதை',
      nameKn: 'ಹೊಸೂರು ಟೌನ್ / NH-44 ಫ್ಲೈಓವರ್ ಬೈಪಾಸ್',
      nameTe: 'హోసూరు టౌన్ / NH-44 ఫ్లైఓవర్ బైపాస్',
      noteEn: 'Avoids Thally Road & Sishya School queue completely',
      noteTa: 'தளி ரோடு & சிஷ்யா பள்ளி நெரிசலை முழுமையாக தவிர்க்கலாம்',
      noteKn: 'ತಳಿ ರಸ್ತೆ ಮತ್ತು ಶಿಷ್ಯ ಶಾಲೆ ಟ್ರಾಫಿಕ್ ಸಂಪೂರ್ಣವಾಗಿ ತಪ್ಪಿಸಬಹುದು',
      noteTe: 'తళి రోడ్ & శిష్య స్కూల్ రద్దీని పూర్తిగా తప్పించుకోవచ్చు',
      extraMinutes: nh44BypassExtra,
      recommended: estimatedGatePenaltyMin >= nh44BypassExtra,
      mapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${gate.lat},${gate.lng}&waypoints=12.7322,77.8298&travelmode=driving`,
    },
  ];
}
