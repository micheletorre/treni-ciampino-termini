import { getFallbackTrains } from '../data/fallbackSchedule';
import type { Direction, TrainDeparture, TrainsResponse } from '../types/trains';

const CACHE_KEY_PREFIX = 'treni_cache_v1_';
const CACHE_TTL_MS = 15 * 60 * 1000;

function saveCache(direction: Direction, payload: TrainsResponse): void {
  try {
    localStorage.setItem(
      `${CACHE_KEY_PREFIX}${direction}`,
      JSON.stringify({ savedAt: Date.now(), payload })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function loadCache(direction: Direction): TrainsResponse | null {
  try {
    const raw = localStorage.getItem(`${CACHE_KEY_PREFIX}${direction}`);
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

export async function loadTrains(direction: Direction): Promise<TrainsResponse> {
  const stationName =
    direction === 'ciampino-termini' ? 'Ciampino' : 'Roma Termini';
  const stationCode =
    direction === 'ciampino-termini' ? 'S08650' : 'S08409';
  const targetName =
    direction === 'ciampino-termini' ? 'Roma Termini' : 'Ciampino';

  try {
    const response = await fetch(`/api/trains?direction=${direction}`, {
      signal: AbortSignal.timeout(8500),
    });

    if (response.ok) {
      const data = (await response.json()) as TrainsResponse;
      if (Array.isArray(data.trains) && data.trains.length > 0) {
        saveCache(direction, data);
        return data;
      }
    }
  } catch {
    // Network error or timeout — fall through to cache/fallback
  }

  const cached = loadCache(direction);
  if (cached && cached.trains.length > 0) {
    return cached;
  }

  return {
    direction,
    stationName,
    stationCode,
    targetName,
    updatedAt: new Date().toISOString(),
    source: 'fallback',
    trains: getFallbackTrains(direction),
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
