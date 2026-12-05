import type {
  CommuteVerdict,
  FusionResult,
  TrafficSnapshot,
  WeatherSnapshot,
} from '@/types/gate';
import { formatIstClock } from './time';

function getRainNote(
  weather: WeatherSnapshot | null
): { en: string | null; ta: string | null } {
  if (!weather) return { en: null, ta: null };

  const rainingNow = weather.precipitationMm >= 0.2 || weather.weatherCode >= 51;
  const nextHourRainProb = weather.hourlyForecast[0]?.precipitationProbability ?? 0;

  if (rainingNow) {
    return {
      en: 'Rain in Hosur right now — queues near LC 104 may clear slower.',
      ta: 'ஓசூரில் தற்போது மழை — கேட் திறந்த பின் வரிசை மெதுவாக நகரலாம்.',
    };
  }

  if (nextHourRainProb >= 60) {
    return {
      en: `${nextHourRainProb}% chance of rain within the hour — plan two-wheeler trips accordingly.`,
      ta: `அடுத்த ஒரு மணி நேரத்தில் ${nextHourRainProb}% மழை வாய்ப்பு உள்ளது.`,
    };
  }

  return { en: null, ta: null };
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
    const reopenTextEn = fusion.expectedChangeIso
      ? isMultiTrain && fusion.multiTrainTrap
        ? `${fusion.multiTrainTrap.trainCount} trains passing back-to-back (~${fusion.multiTrainTrap.durationMinutes}m block). Expected to reopen around ${formatIstClock(fusion.expectedChangeIso)} (~${fusion.minutesUntilChange ?? 5}m left).`
        : `Expected to reopen around ${formatIstClock(fusion.expectedChangeIso)} (~${fusion.minutesUntilChange ?? 5} min wait).`
      : 'No passenger reopen time available — likely a freight train or active queue.';
    const reopenTextTa = fusion.expectedChangeIso
      ? isMultiTrain && fusion.multiTrainTrap
        ? `${fusion.multiTrainTrap.trainCount} ரயில்கள் அடுத்தடுத்து செல்கின்றன (~${fusion.multiTrainTrap.durationMinutes} நிமி. மூடல்). சுமார் ${formatIstClock(fusion.expectedChangeIso)} மணிக்கு திறக்க வாய்ப்பு.`
        : `சுமார் ${formatIstClock(fusion.expectedChangeIso)} மணிக்கு திறக்க வாய்ப்பு (~${fusion.minutesUntilChange ?? 5} நிமிடம் காத்திருப்பு).`
      : 'திறக்கும் நேரம் உறுதியாக தெரியவில்லை — சரக்கு ரயில் அல்லது நெரிசல் இருக்கலாம்.';

    return {
      level: 'WAIT',
      headlineEn: isMultiTrain
        ? `Extended closure — ${fusion.multiTrainTrap!.trainCount} back-to-back trains`
        : 'Hold off — gate is likely closed right now',
      headlineTa: isMultiTrain
        ? `நீண்ட மூடல் — ${fusion.multiTrainTrap!.trainCount} ரயில்கள் அடுத்தடுத்து`
        : 'கொஞ்சம் காத்திருங்கள் — கேட் தற்போது மூடப்பட்டிருக்கலாம்',
      detailEn: reopenTextEn,
      detailTa: reopenTextTa,
      rainNoteEn: rain.en,
      rainNoteTa: rain.ta,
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
      detailEn: isMultiTrainNext
        ? `${fusion.multiTrainTrap!.trainCount} trains are stacked back-to-back. Cross only if you can reach the gate within 5 minutes.`
        : `${trainNameEn} is approaching Hosur. Cross only if you are within 5 minutes of the gate.`,
      detailTa: isMultiTrainNext
        ? `${fusion.multiTrainTrap!.trainCount} ரயில்கள் அடுத்தடுத்து கடக்கின்றன. 5 நிமிடத்திற்குள் கேட்டை அடைய முடிந்தால் மட்டும் செல்லவும்.`
        : `${trainNameTa} ஓசூரை நெருங்குகிறது. 5 நிமிட தூரத்திற்குள் இருந்தால் மட்டும் செல்லவும்.`,
      rainNoteEn: rain.en,
      rainNoteTa: rain.ta,
    };
  }

  // OPEN
  const mins = fusion.minutesUntilChange;

  if (fusion.queueClearance) {
    return {
      level: 'CAUTION',
      headlineEn: `Gate open — clearing backlog (~${fusion.queueClearance.estimatedMinutes}m)`,
      headlineTa: `கேட் திறந்தது — வரிசை சீராக ~${fusion.queueClearance.estimatedMinutes} நிமி. ஆகும்`,
      detailEn: fusion.queueClearance.reasonEn,
      detailTa: fusion.queueClearance.reasonTa,
      rainNoteEn: rain.en,
      rainNoteTa: rain.ta,
    };
  }

  if (heavyTraffic) {
    return {
      level: 'CAUTION',
      headlineEn: 'Gate likely open, but Thally Road traffic is slow',
      headlineTa: 'கேட் திறந்திருக்கலாம், ஆனால் தளி ரோட்டில் போக்குவரத்து மெதுவாக உள்ளது',
      detailEn: mins
        ? `Next train closure is in ~${mins} min. Expect slow movement near the crossing.`
        : 'No immediate train closure, though traffic around the gate is congested.',
      detailTa: mins
        ? `அடுத்த கேட் மூடல் ~${mins} நிமிடத்தில். கேட் அருகே போக்குவரத்து மெதுவாக உள்ளது.`
        : 'தற்போது ரயில் இல்லை, ஆனால் கேட் அருகே நெரிசல் உள்ளது.',
      rainNoteEn: rain.en,
      rainNoteTa: rain.ta,
    };
  }

  return {
    level: 'GO',
    headlineEn: 'Good time to cross — leave now',
    headlineTa: 'கடக்க நல்ல நேரம் — இப்போதே செல்லலாம்',
    detailEn: mins
      ? `Gate likely open for the next ~${mins} mins with smooth traffic.`
      : 'No upcoming train closures for the rest of the window.',
    detailTa: mins
      ? `அடுத்த ~${mins} நிமிடங்களுக்கு கேட் திறந்திருக்கும், போக்குவரத்து சீராக உள்ளது.`
      : 'தற்போது எந்த ரயில் மூடலும் இல்லை.',
    rainNoteEn: rain.en,
    rainNoteTa: rain.ta,
  };
}
