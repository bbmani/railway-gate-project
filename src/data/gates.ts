import type { GateConfig } from '@/types/gate';

export const DEFAULT_GATE_ID = 'lc-104-thally-road';

export const GATES: GateConfig[] = [
  {
    id: 'lc-104-thally-road',
    code: 'LC 104',
    nameEn: 'Thally Road Gate',
    nameTa: 'தளி ரோடு ரயில்வே கேட்',
    landmarkEn: 'Near Sishya School, Thally Road, Hosur',
    landmarkTa: 'சிஷ்யா பள்ளி அருகில், தளி ரோடு, ஓசூர்',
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
];

export function getGateById(gateId: string): GateConfig | undefined {
  return GATES.find((g) => g.id === gateId && g.isActive);
}
