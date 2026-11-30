import { getFallbackTrains } from '../data/fallbackSchedule';
import {
  STATIONS,
  type StationId,
  type TrainDeparture,
  type TrainsResponse,
} from '../types/trains';

const CACHE_KEY_PREFIX = 'treni_cache_v3_';
const CACHE_TTL_MS = 15 * 60 * 1000;

function routeKey(from: StationId, to: StationId): string {
  return `${from}_${to}`;
}

function saveCache(from: StationId, to: StationId, payload: TrainsResponse): void {
  try {
    localStorage.setItem(
      `${CACHE_KEY_PREFIX}${routeKey(from, to)}`,
      JSON.stringify({ savedAt: Date.now(), payload })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function loadCache(from: StationId, to: StationId): TrainsResponse | null {
  try {
    const raw = localStorage.getItem(`${CACHE_KEY_PREFIX}${routeKey(from, to)}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt: number; payload: TrainsResponse };
    if (Date.now() - parsed.savedAt > CACHE_TTL_MS) return null;
    return {
      ...parsed.payload,
      source: 'cache',
    };
  } catch {
    return null;
  }
}

export async function loadTrains(
  from: StationId,
  to: StationId
): Promise<TrainsResponse> {
  const station = STATIONS[from];
  const target = STATIONS[to];

  try {
    const response = await fetch(`/api/trains?from=${from}&to=${to}`, {
      signal: AbortSignal.timeout(8500),
    });

    if (response.ok) {
      const data = (await response.json()) as TrainsResponse;
      if (Array.isArray(data.trains) && data.trains.length > 0) {
        saveCache(from, to, data);
        return data;
      }
    }
  } catch {
    // Network error or timeout — fall through to cache/fallback
  }

  const cached = loadCache(from, to);
  if (cached && cached.trains.length > 0) {
    return cached;
  }

  return {
    from,
    to,
    stationName: station.name,
    stationCode: station.code,
    targetName: target.name,
    updatedAt: new Date().toISOString(),
    source: 'fallback',
    trains: getFallbackTrains(from, to),
  };
}

export function getMinutesUntilDeparture(
  train: TrainDeparture,
  nowMs: number = Date.now()
): number {
  const effectiveDepartureMs =
    train.departureTimestamp + train.delayMinutes * 60 * 1000;
  return Math.round((effectiveDepartureMs - nowMs) / 60000);
}
