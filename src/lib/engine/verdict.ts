import type {
  CommuteVerdict,
  FusionResult,
  TrafficSnapshot,
  WeatherSnapshot,
} from '@/types/gate';
import { formatIstClock } from './time';

function getRainNote(
  weather: WeatherSnapshot | null
): { en: string | null; ta: string | null; kn: string | null; te: string | null } {
  if (!weather) return { en: null, ta: null, kn: null, te: null };

  const rainingNow = weather.precipitationMm >= 0.2 || weather.weatherCode >= 51;
  const nextHourRainProb = weather.hourlyForecast[0]?.precipitationProbability ?? 0;

  if (rainingNow) {
    return {
      en: 'Rain in Hosur right now — queues near the gate may clear slower.',
      ta: 'ஓசூரில் தற்போது மழை — கேட் திறந்த பின் வரிசை மெதுவாக நகரலாம்.',
      kn: 'ಹೊಸೂರಿನಲ್ಲಿ ಈಗ ಮಳೆ ಬರುತ್ತಿದೆ — ಗೇಟ್ ತೆರೆದ ನಂತರ ವಾಹನ ಸಾಲು ನಿಧಾನವಾಗಿ ಕರಗಬಹುದು.',
      te: 'హోసూరులో ప్రస్తుతం వర్షం — గేట్ తెరిచిన తర్వాత క్యూ నెమ్మదిగా కదలవచ్చు.',
    };
  }

  if (nextHourRainProb >= 60) {
    return {
      en: `${nextHourRainProb}% chance of rain within the hour — plan two-wheeler trips accordingly.`,
      ta: `அடுத்த ஒரு மணி நேரத்தில் ${nextHourRainProb}% மழை வாய்ப்பு உள்ளது.`,
      kn: `ಮುಂದಿನ ಒಂದು ಗಂಟೆಯಲ್ಲಿ ${nextHourRainProb}% ಮಳೆ ಸಾಧ್ಯತೆ ಇದೆ.`,
      te: `తదుపరి గంటలో ${nextHourRainProb}% వర్షం పడే అవకాశం ఉంది.`,
    };
  }

  return { en: null, ta: null, kn: null, te: null };
}

export function generateCommuteVerdict(params: {
  fusion: FusionResult;
  traffic: TrafficSnapshot | null;
  weather: WeatherSnapshot | null;
}): CommuteVerdict {
  const { fusion, traffic, weather } = params;
  const rain = getRainNote(weather);
  const heavyTraffic =
    traffic?.provider === 'tomtom' && traffic.congestionRatio < 0.55;

  if (fusion.state === 'CLOSED') {
    const isMultiTrain = Boolean(fusion.multiTrainTrap?.isActive);
    const reopenClock = fusion.expectedChangeIso
      ? formatIstClock(fusion.expectedChangeIso)
      : null;
    const waitMin = fusion.minutesUntilChange ?? 5;

    const reopenTextEn = reopenClock
      ? isMultiTrain && fusion.multiTrainTrap
        ? `${fusion.multiTrainTrap.trainCount} trains passing back-to-back (~${fusion.multiTrainTrap.durationMinutes}m block). Expected to reopen around ${reopenClock} (~${waitMin}m left).`
        : `Expected to reopen around ${reopenClock} (~${waitMin} min wait).`
      : 'No passenger reopen time available — likely a freight train or active queue.';

    const reopenTextTa = reopenClock
      ? isMultiTrain && fusion.multiTrainTrap
        ? `${fusion.multiTrainTrap.trainCount} ரயில்கள் அடுத்தடுத்து செல்கின்றன (~${fusion.multiTrainTrap.durationMinutes} நிமி. மூடல்). சுமார் ${reopenClock} மணிக்கு திறக்க வாய்ப்பு.`
        : `சுமார் ${reopenClock} மணிக்கு திறக்க வாய்ப்பு (~${waitMin} நிமிடம் காத்திருப்பு).`
      : 'திறக்கும் நேரம் உறுதியாக தெரியவில்லை — சரக்கு ரயில் அல்லது நெரிசல் இருக்கலாம்.';

    const reopenTextKn = reopenClock
      ? isMultiTrain && fusion.multiTrainTrap
        ? `${fusion.multiTrainTrap.trainCount} ರೈಲುಗಳು ಒಂದರ ಹಿಂದೆ ಒಂದು ಸಾಗುತ್ತಿವೆ (~${fusion.multiTrainTrap.durationMinutes} ನಿಮಿ. ಮುಚ್ಚುವಿಕೆ). ಸುಮಾರು ${reopenClock} ಕ್ಕೆ ತೆರೆಯುವ ಸಾಧ್ಯತೆ.`
        : `ಸುಮಾರು ${reopenClock} ಕ್ಕೆ ತೆರೆಯುವ ಸಾಧ್ಯತೆ (~${waitMin} ನಿಮಿಷ ಕಾಯುವಿಕೆ).`
      : 'ತೆರೆಯುವ ಸಮಯ ಖಚಿತವಿಲ್ಲ — ಗೂಡ್ಸ್ ರೈಲು ಅಥವಾ ಟ್ರಾಫಿಕ್ ಜಾಮ್ ಇರಬಹುದು.';

    const reopenTextTe = reopenClock
      ? isMultiTrain && fusion.multiTrainTrap
        ? `${fusion.multiTrainTrap.trainCount} రైళ్లు వరుసగా వెళ్తున్నాయి (~${fusion.multiTrainTrap.durationMinutes} నిమి. మూసివేత). సుమారు ${reopenClock} కు తెరిచే అవకాశం.`
        : `సుమారు ${reopenClock} కు తెరిచే అవకాశం (~${waitMin} నిమిషాల వేచి చూపు).`
      : 'తెరిచే సమయం ఖచ్చితంగా తెలియదు — గూడ్స్ రైలు లేదా ట్రాఫిక్ క్యూ ఉండవచ్చు.';

    return {
      level: 'WAIT',
      headlineEn: isMultiTrain
        ? `Extended closure — ${fusion.multiTrainTrap!.trainCount} back-to-back trains`
        : 'Hold off — gate is likely closed right now',
      headlineTa: isMultiTrain
        ? `நீண்ட மூடல் — ${fusion.multiTrainTrap!.trainCount} ரயில்கள் அடுத்தடுத்து`
        : 'கொஞ்சம் காத்திருங்கள் — கேட் தற்போது மூடப்பட்டிருக்கலாம்',
      headlineKn: isMultiTrain
        ? `ದೀರ್ಘ ಮುಚ್ಚುವಿಕೆ — ${fusion.multiTrainTrap!.trainCount} ರೈಲುಗಳು ಒಂದರ ಹಿಂದೆ ಒಂದು`
        : 'ಸ್ವಲ್ಪ ಕಾಯಿರಿ — ಗೇಟ್ ಈಗ ಮುಚ್ಚಿರುವ ಸಾಧ್ಯತೆ ಇದೆ',
      headlineTe: isMultiTrain
        ? `సుదీర్ఘ మూసివేత — ${fusion.multiTrainTrap!.trainCount} రైళ్లు వరుసగా`
        : 'కాసేపు ఆగండి — గేట్ ప్రస్తుతం మూసి ఉండే అవకాశం ఉంది',
      detailEn: reopenTextEn,
      detailTa: reopenTextTa,
      detailKn: reopenTextKn,
      detailTe: reopenTextTe,
      rainNoteEn: rain.en,
      rainNoteTa: rain.ta,
      rainNoteKn: rain.kn,
      rainNoteTe: rain.te,
    };
  }

  if (fusion.state === 'CLOSING_SOON') {
    const mins = fusion.minutesUntilChange ?? 10;
    const isMultiTrainNext = Boolean(
      fusion.multiTrainTrap && !fusion.multiTrainTrap.isActive
    );
    const trainNameEn =
      fusion.nextClosure?.trains[0]?.trainNameEn ?? 'Upcoming train';
    const trainNameTa =
      fusion.nextClosure?.trains[0]?.trainNameTa ?? 'அடுத்த ரயில்';

    return {
      level: 'CAUTION',
      headlineEn: isMultiTrainNext
        ? `Back-to-back closure in ~${mins}m (~${fusion.multiTrainTrap!.durationMinutes}m wait)`
        : `Hurry or wait — closing in ~${mins} min`,
      headlineTa: isMultiTrainNext
        ? `~${mins} நிமிடத்தில் நீண்ட மூடல் (${fusion.multiTrainTrap!.trainCount} ரயில்கள்)`
        : `விரைவாக கடக்கவும் அல்லது காத்திருக்கவும் — ~${mins} நிமிடத்தில் மூடப்படும்`,
      headlineKn: isMultiTrainNext
        ? `~${mins} ನಿಮಿ. ನಲ್ಲಿ ದೀರ್ಘ ಮುಚ್ಚುವಿಕೆ (${fusion.multiTrainTrap!.trainCount} ರೈಲುಗಳು)`
        : `ಬೇಗ ದಾಟಿ ಅಥವಾ ಕಾಯಿರಿ — ~${mins} ನಿಮಿ. ನಲ್ಲಿ ಮುಚ್ಚಲಿದೆ`,
      headlineTe: isMultiTrainNext
        ? `~${mins} నిమి. లో సుదీర్ఘ మూసివేత (${fusion.multiTrainTrap!.trainCount} రైళ్లు)`
        : `త్వరగా దాటండి లేదా ఆగండి — ~${mins} నిమి. లో మూసివేయబడుతుంది`,
      detailEn: isMultiTrainNext
        ? `${fusion.multiTrainTrap!.trainCount} trains are stacked back-to-back. Cross only if you can reach the gate within 5 minutes.`
        : `${trainNameEn} is approaching Hosur. Cross only if you are within 5 minutes of the gate.`,
      detailTa: isMultiTrainNext
        ? `${fusion.multiTrainTrap!.trainCount} ரயில்கள் அடுத்தடுத்து கடக்கின்றன. 5 நிமிடத்திற்குள் கேட்டை அடைய முடிந்தால் மட்டும் செல்லவும்.`
        : `${trainNameTa} ஓசூரை நெருங்குகிறது. 5 நிமிட தூரத்திற்குள் இருந்தால் மட்டும் செல்லவும்.`,
      detailKn: isMultiTrainNext
        ? `${fusion.multiTrainTrap!.trainCount} ರೈಲುಗಳು ಒಂದರ ಹಿಂದೆ ಒಂದು ಬರುತ್ತಿವೆ. 5 ನಿಮಿಷದಲ್ಲಿ ಗೇಟ್ ತಲುಪುವುದಾದರೆ ಮಾತ್ರ ಹೊರಡಿ.`
        : `${trainNameEn} ಹೊಸೂರು ಸಮೀಪಿಸುತ್ತಿದೆ. 5 ನಿಮಿಷದ ದೂರದಲ್ಲಿದ್ದರೆ ಮಾತ್ರ ದಾಟಿ.`,
      detailTe: isMultiTrainNext
        ? `${fusion.multiTrainTrap!.trainCount} రైళ్లు వరుసగా వస్తున్నాయి. 5 నిమిషాల్లో గేట్ చేరుకోగలిగితే మాత్రమే వెళ్లండి.`
        : `${trainNameEn} హోసూరును సమీపిస్తోంది. 5 నిమిషాల దూరంలో ఉంటే మాత్రమే దాటండి.`,
      rainNoteEn: rain.en,
      rainNoteTa: rain.ta,
      rainNoteKn: rain.kn,
      rainNoteTe: rain.te,
    };
  }

  // OPEN
  const mins = fusion.minutesUntilChange;

  if (fusion.queueClearance) {
    return {
      level: 'CAUTION',
      headlineEn: `Gate open — clearing backlog (~${fusion.queueClearance.estimatedMinutes}m)`,
      headlineTa: `கேட் திறந்தது — வரிசை சீராக ~${fusion.queueClearance.estimatedMinutes} நிமி. ஆகும்`,
      headlineKn: `ಗೇಟ್ ತೆರೆದಿದೆ — ಸಾಲು ಕರಗಲು ~${fusion.queueClearance.estimatedMinutes} ನಿಮಿ. ಆಗಬಹುದು`,
      headlineTe: `గేట్ తెరిచారు — క్యూ క్లియర్ అవడానికి ~${fusion.queueClearance.estimatedMinutes} నిమి. పట్టవచ్చు`,
      detailEn: fusion.queueClearance.reasonEn,
      detailTa: fusion.queueClearance.reasonTa,
      detailKn: fusion.queueClearance.reasonKn,
      detailTe: fusion.queueClearance.reasonTe,
      rainNoteEn: rain.en,
      rainNoteTa: rain.ta,
      rainNoteKn: rain.kn,
      rainNoteTe: rain.te,
    };
  }

  if (heavyTraffic) {
    return {
      level: 'CAUTION',
      headlineEn: 'Gate likely open, but corridor traffic is slow',
      headlineTa: 'கேட் திறந்திருக்கலாம், ஆனால் போக்குவரத்து மெதுவாக உள்ளது',
      headlineKn: 'ಗೇಟ್ ತೆರೆದಿರಬಹುದು, ಆದರೆ ರಸ್ತೆ ಟ್ರಾಫಿಕ್ ನಿಧಾನವಾಗಿದೆ',
      headlineTe: 'గేట్ తెరిచి ఉండవచ్చు, కానీ రోడ్డు ట్రాఫిక్ నెమ్మదిగా ఉంది',
      detailEn: mins
        ? `Next train closure is in ~${mins} min. Expect slow movement near the crossing.`
        : 'No immediate train closure, though traffic around the gate is congested.',
      detailTa: mins
        ? `அடுத்த கேட் மூடல் ~${mins} நிமிடத்தில். கேட் அருகே போக்குவரத்து மெதுவாக உள்ளது.`
        : 'தற்போது ரயில் இல்லை, ஆனால் கேட் அருகே நெரிசல் உள்ளது.',
      detailKn: mins
        ? `ಮುಂದಿನ ಗೇಟ್ ಮುಚ್ಚುವಿಕೆ ~${mins} ನಿಮಿ. ನಲ್ಲಿ. ಗೇಟ್ ಬಳಿ ವಾಹನ ದಟ್ಟಣೆ ಇದೆ.`
        : 'ತಕ್ಷಣ ರೈಲು ಇಲ್ಲ, ಆದರೆ ಗೇಟ್ ಬಳಿ ಟ್ರಾಫಿಕ್ ನಿಧಾನವಾಗಿದೆ.',
      detailTe: mins
        ? `తదుపరి గేట్ మూసివేత ~${mins} నిమి. లో ఉంది. గేట్ దగ్గర ట్రాఫిక్ నెమ్మదిగా ఉంది.`
        : 'ప్రస్తుతం రైలు లేదు, కానీ గేట్ దగ్గర ట్రాఫిక్ రద్దీ ఉంది.',
      rainNoteEn: rain.en,
      rainNoteTa: rain.ta,
      rainNoteKn: rain.kn,
      rainNoteTe: rain.te,
    };
  }

  return {
    level: 'GO',
    headlineEn: 'Good time to cross — leave now',
    headlineTa: 'கடக்க நல்ல நேரம் — இப்போதே செல்லலாம்',
    headlineKn: 'ದಾಟಲು ಉತ್ತಮ ಸಮಯ — ಈಗಲೇ ಹೊರಡಿ',
    headlineTe: 'దాటడానికి మంచి సమయం — ఇప్పుడే బయలుదేరండి',
    detailEn: mins
      ? `Gate likely open for the next ~${mins} mins with smooth traffic.`
      : 'No upcoming train closures for the rest of the window.',
    detailTa: mins
      ? `அடுத்த ~${mins} நிமிடங்களுக்கு கேட் திறந்திருக்கும், போக்குவரத்து சீராக உள்ளது.`
      : 'தற்போது எந்த ரயில் மூடலும் இல்லை.',
    detailKn: mins
      ? `ಮುಂದಿನ ~${mins} ನಿಮಿಷಗಳವರೆಗೆ ಗೇಟ್ ತೆರೆದಿರುವ ಸಾಧ್ಯತೆ, ಟ್ರಾಫಿಕ್ ಸುಗಮವಾಗಿದೆ.`
      : 'ಮುಂದಿನ ಅವಧಿಯಲ್ಲಿ ಯಾವುದೇ ರೈಲು ಮುಚ್ಚುವಿಕೆ ಇಲ್ಲ.',
    detailTe: mins
      ? `తదుపరి ~${mins} నిమిషాల పాటు గేట్ తెరిచి ఉంటుంది, ట్రాఫిక్ సాఫీగా ఉంది.`
      : 'తదుపరి సమయంలో ఎలాంటి రైలు మూసివేత లేదు.',
    rainNoteEn: rain.en,
    rainNoteTa: rain.ta,
    rainNoteKn: rain.kn,
    rainNoteTe: rain.te,
  };
}
