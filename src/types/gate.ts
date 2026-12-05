export type Locale = 'en' | 'ta' | 'kn' | 'te';

export type LocalizedText = Record<Locale, string>;

export type GateState = 'OPEN' | 'CLOSING_SOON' | 'CLOSED';
export type ConfidenceLevel = 'HIGH' | 'MEDIUM' | 'LOW';
export type TrainDirection = 'northbound' | 'southbound';
export type TrainType = 'VB' | 'EXP' | 'MEMU' | 'PASS' | 'SPL';
export type ReportStatus = 'OPEN' | 'CLOSED';
export type ReportReasonTag =
  | 'train_passing'
  | 'freight_train'
  | 'long_queue'
  | 'just_opened';

export interface GateConfig {
  id: string;
  code: string;
  nameEn: string;
  nameTa: string;
  nameKn?: string;
  nameTe?: string;
  landmarkEn: string;
  landmarkTa: string;
  landmarkKn?: string;
  landmarkTe?: string;
  lat: number;
  lng: number;
  stationCode: string;
  sideOfStation: 'north' | 'south';
  approachOffsetMin: number;
  departOffsetMin: number;
  closureBeforeMin: number;
  closureAfterMin: number;
  isActive: boolean;
}

export interface TrainSchedule {
  trainNumber: string;
  trainNameEn: string;
  trainNameTa: string;
  trainType: TrainType;
  stationCode: string;
  direction: TrainDirection;
  originCode: string;
  destinationCode: string;
  scheduledArrival: string | null; // "HH:MM" in IST
  scheduledDeparture: string | null; // "HH:MM" in IST
  runsOnDays: number[]; // ISO weekdays: 1 (Mon) .. 7 (Sun)
  terminatesAtStation: boolean;
  originatesAtStation: boolean;
}

export interface LiveTrainStatus {
  trainNumber: string;
  serviceDate: string; // YYYY-MM-DD in IST
  delayMinutes: number;
  liveArrivalIso: string | null;
  liveDepartureIso: string | null;
  currentLocation: string | null;
  statusText: string | null;
  isCancelled: boolean;
  provider: 'rapidapi' | 'indianrailapi' | 'static';
  fetchedAt: string;
  expiresAt: string;
}

export interface ComputedTrainCrossing {
  trainNumber: string;
  trainNameEn: string;
  trainNameTa: string;
  trainType: TrainType;
  direction: TrainDirection;
  originCode: string;
  destinationCode: string;
  scheduledStationTimeIso: string;
  estimatedCrossingIso: string;
  windowStartIso: string;
  windowEndIso: string;
  delayMinutes: number;
  isLive: boolean;
  isCancelled: boolean;
  currentLocation: string | null;
  statusText: string | null;
}

export interface MergedClosureWindow {
  startIso: string;
  endIso: string;
  trains: ComputedTrainCrossing[];
}

export interface TimelineSegment {
  type: 'OPEN' | 'CLOSED';
  startIso: string;
  endIso: string;
  durationMinutes: number;
  trains: ComputedTrainCrossing[];
}

export interface TrafficSnapshot {
  gateId: string;
  currentSpeedKmh: number;
  freeFlowSpeedKmh: number;
  currentTravelTimeSec: number;
  freeFlowTravelTimeSec: number;
  congestionRatio: number; // currentSpeed / freeFlowSpeed (0..1)
  roadClosure: boolean;
  confidence: number | null;
  provider: 'tomtom' | 'fallback';
  fetchedAt: string;
  expiresAt: string;
}

export interface HourlyWeatherPoint {
  timeIso: string;
  temperatureC: number;
  precipitationProbability: number;
  weatherCode: number;
}

export interface WeatherSnapshot {
  locationKey: string;
  temperatureC: number;
  apparentTempC: number;
  humidityPct: number;
  windSpeedKmh: number;
  weatherCode: number;
  precipitationMm: number;
  hourlyForecast: HourlyWeatherPoint[];
  fetchedAt: string;
  expiresAt: string;
}

export interface GateReport {
  id: string;
  gateId: string;
  reportedStatus: ReportStatus;
  reasonTag: ReportReasonTag | null;
  nearGate: boolean;
  distanceMeters: number | null;
  trustWeight: number;
  createdAt: string;
  expiresAt: string;
}

export interface MultiTrainTrapInfo {
  trainCount: number;
  durationMinutes: number;
  windowStartIso: string;
  windowEndIso: string;
  isActive: boolean;
}

export interface QueueClearanceInfo {
  estimatedMinutes: number;
  reasonEn: string;
  reasonTa: string;
  reasonKn: string;
  reasonTe: string;
}

export interface FusionResult {
  state: GateState;
  confidence: ConfidenceLevel;
  primarySource: 'commuter' | 'live_rail' | 'schedule' | 'traffic_stall' | 'clear';
  sourceBadgeEn: string;
  sourceBadgeTa: string;
  sourceBadgeKn: string;
  sourceBadgeTe: string;
  expectedChangeIso: string | null;
  minutesUntilChange: number | null;
  activeClosure: MergedClosureWindow | null;
  nextClosure: MergedClosureWindow | null;
  nextTrain: ComputedTrainCrossing | null;
  multiTrainTrap: MultiTrainTrapInfo | null;
  queueClearance: QueueClearanceInfo | null;
}

export interface CommuteVerdict {
  level: 'GO' | 'CAUTION' | 'WAIT';
  headlineEn: string;
  headlineTa: string;
  headlineKn: string;
  headlineTe: string;
  detailEn: string;
  detailTa: string;
  detailKn: string;
  detailTe: string;
  rainNoteEn: string | null;
  rainNoteTa: string | null;
  rainNoteKn: string | null;
  rainNoteTe: string | null;
}

export interface GateDashboardPayload {
  gate: GateConfig;
  allGates: GateConfig[];
  fusion: FusionResult;
  verdict: CommuteVerdict;
  timeline6h: TimelineSegment[];
  todayTrains: ComputedTrainCrossing[];
  traffic: TrafficSnapshot;
  weather: WeatherSnapshot;
  recentReports: GateReport[];
  storageBackend: 'supabase' | 'memory';
  updatedAt: string;
}
