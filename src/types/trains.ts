export type Direction = 'ciampino-termini' | 'termini-ciampino';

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
  status: 'on-time' | 'delayed' | 'cancelled' | 'not-departed' | 'in-station';
  statusLabel: string;
  isLive: boolean;
}

export interface TrainsResponse {
  direction: Direction;
  stationName: string;
  stationCode: string;
  targetName: string;
  updatedAt: string;
  source: 'live' | 'cache' | 'fallback';
  trains: TrainDeparture[];
}
