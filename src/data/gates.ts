import type { GateConfig } from '@/types/gate';

export const DEFAULT_GATE_ID = 'lc-104-thally-road';

export const GATES: GateConfig[] = [
  {
    id: 'lc-104-thally-road',
    code: 'LC 104',
    nameEn: 'Thally Road Gate',
    nameTa: 'தளி ரோடு ரயில்வே கேட்',
    nameKn: 'ತಳಿ ರಸ್ತೆ ರೈಲ್ವೆ ಗೇಟ್',
    nameTe: 'తళి రోడ్ రైల్వే గేట్',
    landmarkEn: 'Near Sishya School, Thally Road, Hosur',
    landmarkTa: 'சிஷ்யா பள்ளி அருகில், தளி ரோடு, ஓசூர்',
    landmarkKn: 'ಶಿಷ್ಯ ಶಾಲೆ ಹತ್ತಿರ, ತಳಿ ರಸ್ತೆ, ಹೊಸೂರು',
    landmarkTe: 'శిష్య స్కూల్ దగ్గర, తళి రోడ్, హోసూరు',
    // ~1.25 km NW of Hosur Railway Station (12.7184, 77.8229), right by Sishya School
    lat: 12.7263,
    lng: 77.8145,
    stationCode: 'HSRA',
    sideOfStation: 'north',
    approachOffsetMin: 3,
    departOffsetMin: 3,
    closureBeforeMin: 8,
    closureAfterMin: 4,
    isActive: true,
  },
  {
    id: 'lc-102-mathigiri-rd',
    code: 'LC 102',
    nameEn: 'Mathigiri / Sevaganapalli Gate',
    nameTa: 'மத்திகிரி / சேவகனப்பள்ளி கேட்',
    nameKn: 'ಮತ್ತಿಗಿರಿ / ಸೇವಗನಪಲ್ಲಿ ಗೇಟ್',
    nameTe: 'మత్తిగిరి / సేవగనపల్లి గేట్',
    landmarkEn: 'North Hosur Corridor (towards Anekal Rd)',
    landmarkTa: 'வடக்கு ஓசூர் வழித்தடம் (ஆனேக்கல் நோக்கி)',
    landmarkKn: 'ಉತ್ತರ ಹೊಸೂರು ಮಾರ್ಗ (ಆನೇಕಲ್ ರಸ್ತೆ ಕಡೆಗೆ)',
    landmarkTe: 'ఉత్తర హోసూరు మార్గం (ఆనేకల్ రోడ్ వైపు)',
    lat: 12.7378,
    lng: 77.798,
    stationCode: 'HSRA',
    sideOfStation: 'north',
    approachOffsetMin: 6,
    departOffsetMin: 6,
    closureBeforeMin: 8,
    closureAfterMin: 4,
    isActive: true,
  },
  {
    id: 'lc-107-kelamangalam-rd',
    code: 'LC 107',
    nameEn: 'Kelamangalam Road Gate',
    nameTa: 'கேளமங்கலம் ரோடு கேட்',
    nameKn: 'ಕೆಲಮಂಗಲಂ ರಸ್ತೆ ಗೇಟ್',
    nameTe: 'కెళమంగళం రోడ్ గేట్',
    landmarkEn: 'South of Hosur Station (towards Kelamangalam)',
    landmarkTa: 'ஓசூர் நிலையத்தின் தெற்கு (கேளமங்கலம் நோக்கி)',
    landmarkKn: 'ಹೊಸೂರು ನಿಲ್ದಾಣದ ದಕ್ಷಿಣ (ಕೆಲಮಂಗಲಂ ಕಡೆಗೆ)',
    landmarkTe: 'హోసూరు స్టేషన్ దక్షిణం (కెళమంగళం వైపు)',
    lat: 12.7075,
    lng: 77.8325,
    stationCode: 'HSRA',
    sideOfStation: 'south',
    approachOffsetMin: 4,
    departOffsetMin: 4,
    closureBeforeMin: 8,
    closureAfterMin: 4,
    isActive: true,
  },
];

export function getGateById(gateId: string): GateConfig | undefined {
  return GATES.find((g) => g.id === gateId && g.isActive);
}
