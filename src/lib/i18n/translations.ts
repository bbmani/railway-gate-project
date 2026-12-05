import type { Locale, ReportReasonTag } from '@/types/gate';

export interface UiStrings {
  appSubtitle: string;
  updatedAgo: (sec: number) => string;
  refresh: string;
  gateStates: {
    OPEN: string;
    CLOSING_SOON: string;
    CLOSED: string;
  };
  confidence: {
    HIGH: string;
    MEDIUM: string;
    LOW: string;
  };
  verdictLabel: string;
  checkInTitle: string;
  checkInSubtitle: string;
  reportClosed: string;
  reportOpen: string;
  useGpsLabel: string;
  reportSuccess: string;
  reportCooldown: (sec: number) => string;
  recentReportsTitle: string;
  noRecentReports: string;
  nearGateBadge: string;
  nextTrainTitle: string;
  noMoreTrains: string;
  towardsBengaluru: string;
  towardsSalem: string;
  estimatedCrossing: string;
  closureWindow: string;
  onTime: string;
  delayedBy: (min: number) => string;
  liveBadge: string;
  scheduleBadge: string;
  timelineTitle: string;
  timelineSubtitle: string;
  openSlot: string;
  closedSlot: string;
  trafficTitle: string;
  trafficSpeedLabel: string;
  trafficFreeFlowLabel: string;
  trafficStatusNormal: string;
  trafficStatusModerate: string;
  trafficStatusHeavy: string;
  openInGoogleMaps: string;
  weatherTitle: string;
  feelsLike: string;
  humidity: string;
  wind: string;
  rainChance: string;
  scheduleTitle: string;
  filterAll: string;
  filterNorth: string;
  filterSouth: string;
  disclaimer: string;
  reasonTags: Record<ReportReasonTag, string>;
}

export const TRANSLATIONS: Record<Locale, UiStrings> = {
  en: {
    appSubtitle: 'Hosur Railway Gate Live',
    updatedAgo: (sec) => (sec < 10 ? 'Updated just now' : `Updated ${sec}s ago`),
    refresh: 'Refresh',
    gateStates: {
      OPEN: 'LIKELY OPEN',
      CLOSING_SOON: 'CLOSING SOON',
      CLOSED: 'LIKELY CLOSED',
    },
    confidence: {
      HIGH: 'High confidence',
      MEDIUM: 'Medium confidence',
      LOW: 'Low confidence',
    },
    verdictLabel: 'Should I leave now?',
    checkInTitle: 'At the gate right now?',
    checkInSubtitle: 'One tap helps Hosur commuters & catches freight trains.',
    reportClosed: 'Gate Closed',
    reportOpen: 'Gate Open',
    useGpsLabel: 'Share GPS for "Verified near gate" badge',
    reportSuccess: 'Thanks! Gate status updated for Hosur commuters.',
    reportCooldown: (sec) =>
      `You already reported recently. Please wait ${Math.ceil(sec / 60)} min.`,
    recentReportsTitle: 'Recent commuter reports (last 15m)',
    noRecentReports: 'No live commuter check-ins in the last 15 minutes.',
    nearGateBadge: 'Verified near gate',
    nextTrainTitle: 'Next Train at LC 104',
    noMoreTrains: 'No upcoming scheduled trains in the next window.',
    towardsBengaluru: 'Towards Bengaluru',
    towardsSalem: 'Towards Salem',
    estimatedCrossing: 'Est. gate crossing',
    closureWindow: 'Predicted closure',
    onTime: 'On time',
    delayedBy: (min) => `+${min}m late`,
    liveBadge: 'LIVE',
    scheduleBadge: 'SCHEDULED',
    timelineTitle: 'Next 6 Hours — Safe Crossing Timeline',
    timelineSubtitle: 'Green = likely open · Red = predicted train closure',
    openSlot: 'Open',
    closedSlot: 'Closed',
    trafficTitle: 'Thally Road Traffic Near LC 104',
    trafficSpeedLabel: 'Current speed',
    trafficFreeFlowLabel: 'Normal',
    trafficStatusNormal: 'Flowing smoothly',
    trafficStatusModerate: 'Slowing down',
    trafficStatusHeavy: 'Heavy congestion / stall',
    openInGoogleMaps: 'Open in Google Maps',
    weatherTitle: 'Hosur Weather',
    feelsLike: 'Feels like',
    humidity: 'Humidity',
    wind: 'Wind',
    rainChance: 'Next 6h rain',
    scheduleTitle: "Today's Trains via Hosur (HSRA)",
    filterAll: 'All',
    filterNorth: 'To Bengaluru',
    filterSouth: 'To Salem',
    disclaimer:
      'Gate status is estimated by combining HSRA train schedules, live feeds, TomTom traffic, and commuter check-ins. Always follow railway signals at the crossing.',
    reasonTags: {
      train_passing: 'Train passing',
      freight_train: 'Goods / freight train',
      long_queue: 'Long queue',
      just_opened: 'Just opened',
    },
  },
  ta: {
    appSubtitle: 'ஓசூர் ரயில்வே கேட் நேரடி நிலவரம்',
    updatedAgo: (sec) =>
      sec < 10 ? 'இப்போது புதுப்பிக்கப்பட்டது' : `${sec} விநாடி முன்`,
    refresh: 'புதுப்பி',
    gateStates: {
      OPEN: 'திறந்திருக்க வாய்ப்பு',
      CLOSING_SOON: 'விரைவில் மூடப்படும்',
      CLOSED: 'மூடப்பட்டிருக்க வாய்ப்பு',
    },
    confidence: {
      HIGH: 'அதிக நம்பகத்தன்மை',
      MEDIUM: 'மிதமான நம்பகத்தன்மை',
      LOW: 'குறைந்த நம்பகத்தன்மை',
    },
    verdictLabel: 'இப்போது புறப்படலாமா?',
    checkInTitle: 'இப்போது கேட் அருகில் இருக்கிறீர்களா?',
    checkInSubtitle:
      'ஒரே தட்டில் ஓசூர் பயணிகளுக்கு உதவுங்கள் (சரக்கு ரயிலையும் அறியலாம்).',
    reportClosed: 'கேட் மூடியுள்ளது',
    reportOpen: 'கேட் திறந்துள்ளது',
    useGpsLabel: 'கேட் அருகிலுள்ள GPS உறுதிப்பாட்டை சேர்க்கவும்',
    reportSuccess: 'நன்றி! ஓசூர் பயணிகளுக்காக நிலவரம் புதுப்பிக்கப்பட்டது.',
    reportCooldown: (sec) =>
      `சற்று முன்பு பதிவிட்டீர்கள். ${Math.ceil(sec / 60)} நிமிடம் காத்திருக்கவும்.`,
    recentReportsTitle: 'சமீபத்திய பயணி தகவல்கள் (கடந்த 15 நிமி.)',
    noRecentReports: 'கடந்த 15 நிமிடங்களில் பயணி தகவல்கள் இல்லை.',
    nearGateBadge: 'கேட் அருகே உறுதி',
    nextTrainTitle: 'LC 104 — அடுத்த ரயில்',
    noMoreTrains: 'அடுத்த சில மணி நேரத்திற்கு அட்டவணை ரயில் இல்லை.',
    towardsBengaluru: 'பெங்களூரு நோக்கி',
    towardsSalem: 'சேலம் நோக்கி',
    estimatedCrossing: 'கேட் கடக்கும் நேரம் (தோராயம்)',
    closureWindow: 'கேட் மூடும் நேரம்',
    onTime: 'சரியான நேரம்',
    delayedBy: (min) => `+${min} நிமி. தாமதம்`,
    liveBadge: 'நேரடி',
    scheduleBadge: 'அட்டவணை',
    timelineTitle: 'அடுத்த 6 மணி நேரம் — பாதுகாப்பான நேரங்கள்',
    timelineSubtitle: 'பச்சை = திறந்திருக்கும் · சிவப்பு = கேட் மூடும் நேரம்',
    openSlot: 'திறந்திருக்கும்',
    closedSlot: 'மூடியிருக்கும்',
    trafficTitle: 'தளி ரோடு போக்குவரத்து (LC 104)',
    trafficSpeedLabel: 'தற்போதைய வேகம்',
    trafficFreeFlowLabel: 'சாதாரண வேகம்',
    trafficStatusNormal: 'சீராக செல்கிறது',
    trafficStatusModerate: 'மெதுவாக நகர்கிறது',
    trafficStatusHeavy: 'கடும் போக்குவரத்து நெரிசல்',
    openInGoogleMaps: 'Google Maps-ல் பார்க்க',
    weatherTitle: 'ஓசூர் வானிலை',
    feelsLike: 'உணரும் வெப்பம்',
    humidity: 'ஈரப்பதம்',
    wind: 'காற்று',
    rainChance: 'அடுத்த 6 மணி மழை',
    scheduleTitle: 'இன்றைய ஓசூர் (HSRA) ரயில்கள்',
    filterAll: 'அனைத்தும்',
    filterNorth: 'பெங்களூரு நோக்கி',
    filterSouth: 'சேலம் நோக்கி',
    disclaimer:
      'இந்த நிலவரம் ஓசூர் ரயில் அட்டவணை, நேரடி தரவு, போக்குவரத்து மற்றும் பயணி தகவல்களின் கணிப்பாகும். எப்போதும் ரயில்வே சிக்னல்களை பின்பற்றவும்.',
    reasonTags: {
      train_passing: 'ரயில் செல்கிறது',
      freight_train: 'சரக்கு ரயில்',
      long_queue: 'நீண்ட வரிசை',
      just_opened: 'இப்போது திறந்தது',
    },
  },
};

export function describeWeatherCode(
  code: number,
  locale: Locale
): string {
  const map: Record<number, { en: string; ta: string }> = {
    0: { en: 'Clear sky', ta: 'தெளிவான வானம்' },
    1: { en: 'Mainly clear', ta: 'பெரும்பாலும் தெளிவு' },
    2: { en: 'Partly cloudy', ta: 'பகுதி மேகமூட்டம்' },
    3: { en: 'Overcast', ta: 'மேகமூட்டம்' },
    45: { en: 'Foggy', ta: 'பனிமூட்டம்' },
    48: { en: 'Dense fog', ta: 'அடர் பனிமூட்டம்' },
    51: { en: 'Light drizzle', ta: 'லேசான தூறல்' },
    53: { en: 'Drizzle', ta: 'தூறல்' },
    55: { en: 'Heavy drizzle', ta: 'கனத்த தூறல்' },
    61: { en: 'Light rain', ta: 'லேசான மழை' },
    63: { en: 'Moderate rain', ta: 'மிதமான மழை' },
    65: { en: 'Heavy rain', ta: 'கனமழை' },
    80: { en: 'Rain showers', ta: 'மழைத் தூறல்' },
    81: { en: 'Moderate showers', ta: 'மிதமான மழை' },
    82: { en: 'Heavy showers', ta: 'கனமழை' },
    95: { en: 'Thunderstorm', ta: 'இடியுடன் மழை' },
  };
  return (map[code] ?? { en: 'Partly cloudy', ta: 'பகுதி மேகமூட்டம்' })[locale];
}
