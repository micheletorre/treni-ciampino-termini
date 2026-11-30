export type StationId = 'ciampino' | 'termini' | 'frascati';

export interface StationInfo {
  id: StationId;
  code: string;
  name: string;
  shortName: string;
}

export const STATIONS: Record<StationId, StationInfo> = {
  ciampino: { id: 'ciampino', code: 'S08650', name: 'Ciampino', shortName: 'Ciampino' },
  termini: { id: 'termini', code: 'S08409', name: 'Roma Termini', shortName: 'Termini' },
  frascati: { id: 'frascati', code: 'S08751', name: 'Frascati', shortName: 'Frascati' },
};

export interface TrainStop {
  stationId: string;
  stationName: string;
  plannedTime: string;
  actualTime: string | null;
  delayMinutes: number;
  platform: string | null;
  isPassed: boolean;
  isSuppressed: boolean;
  isCurrent: boolean;
  stopType: 'P' | 'F' | 'A';
}

export interface TrainDeparture {
  id: string;
  trainNumber: string;
  category: string;
  lineBadge: string;
  destination: string;
  departureTime: string; // HH:mm
  departureTimestamp: number;
  estimatedArrivalTime: string; // HH:mm
  durationMinutes: number;
  delayMinutes: number;
  platform: string | null;
  isProgrammedPlatform: boolean;
  arrivalPlatform: string | null;
  isProgrammedArrivalPlatform: boolean;
  status: 'on-time' | 'delayed' | 'cancelled' | 'not-departed' | 'in-station';
  statusLabel: string;
  tripStatus: 'not-departed' | 'in-transit' | 'arrived' | 'cancelled';
  tripStatusLabel: string;
  currentStation: string | null;
  lastDetectionTime: string | null;
  stops: TrainStop[];
  isLive: boolean;
}

export interface TrainsResponse {
  from: StationId;
  to: StationId;
  stationName: string;
  stationCode: string;
  targetName: string;
  updatedAt: string;
  source: 'live' | 'cache' | 'fallback';
  trains: TrainDeparture[];
}
