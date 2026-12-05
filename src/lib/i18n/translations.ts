import type { GateConfig, Locale, ReportReasonTag } from '@/types/gate';

export interface LocaleOption {
  code: Locale;
  shortLabel: string;
  nativeName: string;
  speechLang: string;
}

export const LOCALE_OPTIONS: LocaleOption[] = [
  { code: 'en', shortLabel: 'EN', nativeName: 'English', speechLang: 'en-IN' },
  { code: 'ta', shortLabel: 'தமிழ்', nativeName: 'தமிழ்', speechLang: 'ta-IN' },
  { code: 'kn', shortLabel: 'ಕನ್ನಡ', nativeName: 'ಕನ್ನಡ', speechLang: 'kn-IN' },
  { code: 'te', shortLabel: 'తెలుగు', nativeName: 'తెలుగు', speechLang: 'te-IN' },
];

export function isSupportedLocale(value: string | null): value is Locale {
  return value === 'en' || value === 'ta' || value === 'kn' || value === 'te';
}

export function pickLocale<T>(
  locale: Locale,
  values: { en: T; ta: T; kn: T; te: T }
): T {
  return values[locale];
}

export function getGateName(gate: GateConfig, locale: Locale): string {
  switch (locale) {
    case 'ta':
      return gate.nameTa;
    case 'kn':
      return gate.nameKn ?? gate.nameEn;
    case 'te':
      return gate.nameTe ?? gate.nameEn;
    default:
      return gate.nameEn;
  }
}

export function getGateLandmark(gate: GateConfig, locale: Locale): string {
  switch (locale) {
    case 'ta':
      return gate.landmarkTa;
    case 'kn':
      return gate.landmarkKn ?? gate.landmarkEn;
    case 'te':
      return gate.landmarkTe ?? gate.landmarkEn;
    default:
      return gate.landmarkEn;
  }
}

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
    trafficTitle: 'Traffic Near Railway Gate',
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
    trafficTitle: 'ரயில்வே கேட் அருகே போக்குவரத்து',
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
  kn: {
    appSubtitle: 'ಹೊಸೂರು ರೈಲ್ವೆ ಗೇಟ್ ನೇರ ಸ್ಥಿತಿ',
    updatedAgo: (sec) =>
      sec < 10 ? 'ಈಗಷ್ಟೇ ನವೀಕರಿಸಲಾಗಿದೆ' : `${sec} ಸೆ. ಹಿಂದೆ`,
    refresh: 'ರಿಫ್ರೆಶ್',
    gateStates: {
      OPEN: 'ತೆರೆದಿರುವ ಸಾಧ್ಯತೆ',
      CLOSING_SOON: 'ಶೀಘ್ರದಲ್ಲೇ ಮುಚ್ಚಲಿದೆ',
      CLOSED: 'ಮುಚ್ಚಿರುವ ಸಾಧ್ಯತೆ',
    },
    confidence: {
      HIGH: 'ಹೆಚ್ಚಿನ ವಿಶ್ವಾಸಾರ್ಹತೆ',
      MEDIUM: 'ಮಧ್ಯಮ ವಿಶ್ವಾಸಾರ್ಹತೆ',
      LOW: 'ಕಡಿಮೆ ವಿಶ್ವಾಸಾರ್ಹತೆ',
    },
    verdictLabel: 'ಈಗ ಹೊರಡಬಹುದೇ?',
    checkInTitle: 'ಈಗ ಗೇಟ್ ಬಳಿ ಇದ್ದೀರಾ?',
    checkInSubtitle:
      'ಒಂದು ಟ್ಯಾಪ್‌ನಿಂದ ಹೊಸೂರು ಪ್ರಯಾಣಿಕರಿಗೆ ಸಹಾಯ ಮಾಡಿ (ಗೂಡ್ಸ್ ರೈಲುಗಳನ್ನೂ ತಿಳಿಸಿ).',
    reportClosed: 'ಗೇಟ್ ಮುಚ್ಚಿದೆ',
    reportOpen: 'ಗೇಟ್ ತೆರೆದಿದೆ',
    useGpsLabel: '"ಗೇಟ್ ಬಳಿ ದೃಢೀಕೃತ" ಬ್ಯಾಡ್ಜ್‌ಗಾಗಿ GPS ಹಂಚಿಕೊಳ್ಳಿ',
    reportSuccess: 'ಧನ್ಯವಾದಗಳು! ಹೊಸೂರು ಪ್ರಯಾಣಿಕರಿಗಾಗಿ ಸ್ಥಿತಿ ನವೀಕರಿಸಲಾಗಿದೆ.',
    reportCooldown: (sec) =>
      `ನೀವು ಈಗಷ್ಟೇ ವರದಿ ಮಾಡಿದ್ದೀರಿ. ದಯವಿಟ್ಟು ${Math.ceil(sec / 60)} ನಿಮಿಷ ಕಾಯಿರಿ.`,
    recentReportsTitle: 'ಇತ್ತೀಚಿನ ಪ್ರಯಾಣಿಕರ ವರದಿಗಳು (ಕಳೆದ 15 ನಿಮಿ.)',
    noRecentReports: 'ಕಳೆದ 15 ನಿಮಿಷಗಳಲ್ಲಿ ಯಾವುದೇ ಪ್ರಯಾಣಿಕರ ವರದಿಗಳಿಲ್ಲ.',
    nearGateBadge: 'ಗೇಟ್ ಬಳಿ ದೃಢೀಕೃತ',
    nextTrainTitle: 'ಮುಂದಿನ ರೈಲು',
    noMoreTrains: 'ಮುಂದಿನ ಅವಧಿಯಲ್ಲಿ ಯಾವುದೇ ನಿಗದಿತ ರೈಲುಗಳಿಲ್ಲ.',
    towardsBengaluru: 'ಬೆಂಗಳೂರು ಕಡೆಗೆ',
    towardsSalem: 'ಸೇಲಂ ಕಡೆಗೆ',
    estimatedCrossing: 'ಅಂದಾಜು ಗೇಟ್ ದಾಟುವ ಸಮಯ',
    closureWindow: 'ಅಂದಾಜು ಗೇಟ್ ಮುಚ್ಚುವಿಕೆ',
    onTime: 'ಸಮಯಕ್ಕೆ ಸರಿಯಾಗಿ',
    delayedBy: (min) => `+${min} ನಿಮಿ. ತಡ`,
    liveBadge: 'ಲೈವ್',
    scheduleBadge: 'ವೇಳಾಪಟ್ಟಿ',
    timelineTitle: 'ಮುಂದಿನ 6 ಗಂಟೆಗಳು — ಸುರಕ್ಷಿತ ದಾಟುವ ಸಮಯ',
    timelineSubtitle: 'ಹಸಿರು = ತೆರೆದಿರುವ ಸಾಧ್ಯತೆ · ಕೆಂಪು = ಅಂದಾಜು ರೈಲು ಮುಚ್ಚುವಿಕೆ',
    openSlot: 'ತೆರೆದಿದೆ',
    closedSlot: 'ಮುಚ್ಚಿದೆ',
    trafficTitle: 'ರೈಲ್ವೆ ಗೇಟ್ ಬಳಿಯ ಟ್ರಾಫಿಕ್',
    trafficSpeedLabel: 'ಪ್ರಸ್ತುತ ವೇಗ',
    trafficFreeFlowLabel: 'ಸಾಮಾನ್ಯ',
    trafficStatusNormal: 'ಸುಗಮವಾಗಿ ಸಾಗುತ್ತಿದೆ',
    trafficStatusModerate: 'ನಿಧಾನವಾಗಿ ಸಾಗುತ್ತಿದೆ',
    trafficStatusHeavy: 'ಭಾರಿ ಟ್ರಾಫಿಕ್ / ಜಾಮ್',
    openInGoogleMaps: 'Google Maps ನಲ್ಲಿ ತೆರೆಯಿರಿ',
    weatherTitle: 'ಹೊಸೂರು ಹವಾಮಾನ',
    feelsLike: 'ಅನುಭವವಾಗುವ ಉಷ್ಣಾಂಶ',
    humidity: 'ತೇವಾಂಶ',
    wind: 'ಗಾಳಿ',
    rainChance: 'ಮುಂದಿನ 6 ಗಂ. ಮಳೆ',
    scheduleTitle: 'ಇಂದಿನ ಹೊಸೂರು (HSRA) ರೈಲುಗಳು',
    filterAll: 'ಎಲ್ಲಾ',
    filterNorth: 'ಬೆಂಗಳೂರು ಕಡೆಗೆ',
    filterSouth: 'ಸೇಲಂ ಕಡೆಗೆ',
    disclaimer:
      'ಈ ಸ್ಥಿತಿಯು HSRA ರೈಲು ವೇಳಾಪಟ್ಟಿ, ನೇರ ಮಾಹಿತಿ, TomTom ಟ್ರಾಫಿಕ್ ಮತ್ತು ಪ್ರಯಾಣಿಕರ ವರದಿಗಳ ಅಂದಾಜಾಗಿದೆ. ಕ್ರಾಸಿಂಗ್‌ನಲ್ಲಿ ಯಾವಾಗಲೂ ರೈಲ್ವೆ ಸಿಗ್ನಲ್ ಪಾಲಿಸಿ.',
    reasonTags: {
      train_passing: 'ರೈಲು ಸಾಗುತ್ತಿದೆ',
      freight_train: 'ಗೂಡ್ಸ್ / ಸರಕು ರೈಲು',
      long_queue: 'ದೊಡ್ಡ ಸಾಲು',
      just_opened: 'ಈಗಷ್ಟೇ ತೆರೆದಿದೆ',
    },
  },
  te: {
    appSubtitle: 'హోసూరు రైల్వే గేట్ లైవ్ స్థితి',
    updatedAgo: (sec) =>
      sec < 10 ? 'ఇప్పుడే అప్‌డేట్ అయింది' : `${sec} సె. క్రితం`,
    refresh: 'రిఫ్రెష్',
    gateStates: {
      OPEN: 'తెరిచి ఉండే అవకాశం',
      CLOSING_SOON: 'త్వరలో మూసివేయబడుతుంది',
      CLOSED: 'మూసి ఉండే అవకాశం',
    },
    confidence: {
      HIGH: 'అధిక విశ్వసనీయత',
      MEDIUM: 'మధ్యస్థ విశ్వసనీయత',
      LOW: 'తక్కువ విశ్వసనీయత',
    },
    verdictLabel: 'ఇప్పుడు బయలుదేరవచ్చా?',
    checkInTitle: 'ఇప్పుడు గేట్ దగ్గర ఉన్నారా?',
    checkInSubtitle:
      'ఒక్క ట్యాప్‌తో హోసూరు ప్రయాణికులకు సహాయం చేయండి (గూడ్స్ రైళ్లను కూడా తెలియజేయవచ్చు).',
    reportClosed: 'గేట్ మూసి ఉంది',
    reportOpen: 'గేట్ తెరిచి ఉంది',
    useGpsLabel: '"గేట్ దగ్గర నిర్ధారణ" బ్యాడ్జ్ కోసం GPS షేర్ చేయండి',
    reportSuccess: 'ధన్యవాదాలు! హోసూరు ప్రయాణికుల కోసం స్థితి అప్‌డేట్ అయింది.',
    reportCooldown: (sec) =>
      `మీరు ఇప్పుడే రిపోర్ట్ చేశారు. దయచేసి ${Math.ceil(sec / 60)} నిమిషం ఆగండి.`,
    recentReportsTitle: 'ఇటీవలి ప్రయాణికుల రిపోర్టులు (గత 15 నిమి.)',
    noRecentReports: 'గత 15 నిమిషాల్లో ఎలాంటి లైవ్ రిపోర్టులు లేవు.',
    nearGateBadge: 'గేట్ దగ్గర నిర్ధారణ',
    nextTrainTitle: 'తదుపరి రైలు',
    noMoreTrains: 'తదుపరి సమయంలో షెడ్యూల్ రైళ్లు ఏవీ లేవు.',
    towardsBengaluru: 'బెంగళూరు వైపు',
    towardsSalem: 'సేలం వైపు',
    estimatedCrossing: 'అంచనా గేట్ క్రాసింగ్',
    closureWindow: 'అంచనా మూసివేత సమయం',
    onTime: 'సమయానికి',
    delayedBy: (min) => `+${min} నిమి. ఆలస్యం`,
    liveBadge: 'లైవ్',
    scheduleBadge: 'షెడ్యూల్',
    timelineTitle: 'తదుపరి 6 గంటలు — సురక్షిత క్రాసింగ్ సమయం',
    timelineSubtitle: 'ఆకుపచ్చ = తెరిచి ఉంటుంది · ఎరుపు = అంచనా రైలు మూసివేత',
    openSlot: 'తెరిచి ఉంది',
    closedSlot: 'మూసి ఉంది',
    trafficTitle: 'రైల్వే గేట్ దగ్గర ట్రాఫిక్',
    trafficSpeedLabel: 'ప్రస్తుత వేగం',
    trafficFreeFlowLabel: 'సాధారణం',
    trafficStatusNormal: 'సాఫీగా సాగుతోంది',
    trafficStatusModerate: 'నెమ్మదిగా సాగుతోంది',
    trafficStatusHeavy: 'భారీ ట్రాఫిక్ / జామ్',
    openInGoogleMaps: 'Google Maps లో తెరవండి',
    weatherTitle: 'హోసూరు వాతావరణం',
    feelsLike: 'అనిపించే ఉష్ణోగ్రత',
    humidity: 'తేమ',
    wind: 'గాలి',
    rainChance: 'తదుపరి 6 గం. వర్షం',
    scheduleTitle: 'నేటి హోసూరు (HSRA) రైళ్లు',
    filterAll: 'అన్నీ',
    filterNorth: 'బెంగళూరు వైపు',
    filterSouth: 'సేలం వైపు',
    disclaimer:
      'ఈ స్థితి HSRA రైలు షెడ్యూల్, లైవ్ ఫీడ్, TomTom ట్రాఫిక్ మరియు ప్రయాణికుల రిపోర్టుల ఆధారంగా అంచనా వేయబడింది. క్రాసింగ్ వద్ద ఎల్లప్పుడూ రైల్వే సిగ్నల్స్ పాటించండి.',
    reasonTags: {
      train_passing: 'రైలు వెళ్తోంది',
      freight_train: 'గూడ్స్ / సరుకు రైలు',
      long_queue: 'పొడవైన క్యూ',
      just_opened: 'ఇప్పుడే తెరిచారు',
    },
  },
};

export function describeWeatherCode(
  code: number,
  locale: Locale
): string {
  const map: Record<number, { en: string; ta: string; kn: string; te: string }> = {
    0: {
      en: 'Clear sky',
      ta: 'தெளிவான வானம்',
      kn: 'ಸ್ಪಷ್ಟ ಆಕಾಶ',
      te: 'నిర్మలమైన ఆకాశం',
    },
    1: {
      en: 'Mainly clear',
      ta: 'பெரும்பாலும் தெளிவு',
      kn: 'ಬಹುತೇಕ ಸ್ಪಷ್ಟ',
      te: 'చాలావరకు నిర్మలం',
    },
    2: {
      en: 'Partly cloudy',
      ta: 'பகுதி மேகமூட்டம்',
      kn: 'ಭಾಗಶಃ ಮೋಡಕವಿದ ವಾತಾವರಣ',
      te: 'పాక్షిక మేఘావృతం',
    },
    3: {
      en: 'Overcast',
      ta: 'மேகமூட்டம்',
      kn: 'ಮೋಡಕವಿದ ವಾತಾವರಣ',
      te: 'మేఘావృతం',
    },
    45: {
      en: 'Foggy',
      ta: 'பனிமூட்டம்',
      kn: 'ಮಂಜು',
      te: 'పొగమంచు',
    },
    48: {
      en: 'Dense fog',
      ta: 'அடர் பனிமூட்டம்',
      kn: 'ದಟ್ಟ ಮಂಜು',
      te: 'దట్టమైన పొగమంచు',
    },
    51: {
      en: 'Light drizzle',
      ta: 'லேசான தூறல்',
      kn: 'ಲಘು ತುಂತುರು ಮಳೆ',
      te: 'తేలికపాటి చినుకులు',
    },
    53: {
      en: 'Drizzle',
      ta: 'தூறல்',
      kn: 'ತುಂತುರು ಮಳೆ',
      te: 'చినుకులు',
    },
    55: {
      en: 'Heavy drizzle',
      ta: 'கனத்த தூறல்',
      kn: 'ಜೋರು ತುಂತುರು ಮಳೆ',
      te: 'భారీ చినుకులు',
    },
    61: {
      en: 'Light rain',
      ta: 'லேசான மழை',
      kn: 'ಲಘು ಮಳೆ',
      te: 'తేలికపాటి వర్షం',
    },
    63: {
      en: 'Moderate rain',
      ta: 'மிதமான மழை',
      kn: 'ಮಧ್ಯಮ ಮಳೆ',
      te: 'మోస్తరు వర్షం',
    },
    65: {
      en: 'Heavy rain',
      ta: 'கனமழை',
      kn: 'ಭಾರಿ ಮಳೆ',
      te: 'భారీ వర్షం',
    },
    80: {
      en: 'Rain showers',
      ta: 'மழைத் தூறல்',
      kn: 'ಮಳೆ ಹನಿಗಳು',
      te: 'వర్షపు జల్లులు',
    },
    81: {
      en: 'Moderate showers',
      ta: 'மிதமான மழை',
      kn: 'ಮಧ್ಯಮ ಜಡಿಮಳೆ',
      te: 'మోస్తరు జల్లులు',
    },
    82: {
      en: 'Heavy showers',
      ta: 'கனமழை',
      kn: 'ಭಾರಿ ಜಡಿಮಳೆ',
      te: 'భారీ జల్లులు',
    },
    95: {
      en: 'Thunderstorm',
      ta: 'இடியுடன் மழை',
      kn: 'ಗುಡುಗು ಸಹಿತ ಮಳೆ',
      te: 'ఉరుములతో వర్షం',
    },
  };
  return (
    map[code] ?? {
      en: 'Partly cloudy',
      ta: 'பகுதி மேகமூட்டம்',
      kn: 'ಭಾಗಶಃ ಮೋಡಕವಿದ ವಾತಾವರಣ',
      te: 'పాక్షిక మేఘావృతం',
    }
  )[locale];
}
