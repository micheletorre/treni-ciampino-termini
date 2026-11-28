export type Direction = 'ciampino-termini' | 'termini-ciampino';

export interface TrainDeparture {
  id: string;
  trainNumber: string;
  category: string;
  lineBadge: string;
  destination: string;
  departureTime: string; // HH:mm in Europe/Rome
  departureTimestamp: number;
  estimatedArrivalTime: string; // HH:mm in Europe/Rome
  durationMinutes: number;
  delayMinutes: number;
  platform: string | null;
  isProgrammedPlatform: boolean;
  status: 'on-time' | 'delayed' | 'cancelled' | 'not-departed' | 'in-station';
  statusLabel: string;
  isLive: boolean;
}

export interface TrainsApiResponse {
  direction: Direction;
  stationName: string;
  stationCode: string;
  targetName: string;
  updatedAt: string;
  source: 'live' | 'fallback';
  trains: TrainDeparture[];
}

export const STATIONS = {
  CIAMPINO: { code: 'S08650', name: 'Ciampino' },
  ROMA_TERMINI: { code: 'S08409', name: 'Roma Termini' },
} as const;

// Destinations from Roma Termini that pass through Ciampino (FL4 & FL6 lines)
const CIAMPINO_CORRIDOR_DESTINATIONS = new Set([
  'CIAMPINO',
  'FRASCATI',
  'ALBANO LAZIALE',
  'VELLETRI',
  'COLLEFERRO-SEGNI-PALIANO',
  'COLLEFERRO',
  'FROSINONE',
  'CASSINO',
  'ROCCASECCA',
  'VENAFRO',
  'ISERNIA',
  'CAMPOBASSO',
  'CASERTA',
  'NAPOLI CENTRALE',
]);

interface ViaggiatrenoDepartureRaw {
  numeroTreno: number;
  categoria?: string | null;
  categoriaDescrizione?: string | null;
  destinazione?: string | null;
  orarioPartenza?: number | null;
  compOrarioPartenza?: string | null;
  ritardo?: number | null;
  binarioEffettivoPartenzaDescrizione?: string | null;
  binarioProgrammatoPartenzaDescrizione?: string | null;
  nonPartito?: boolean;
  inStazione?: boolean;
  provvedimento?: number;
  compNumeroTreno?: string | null;
  compRitardo?: string[] | null;
}

/**
 * Formats a Date into the exact string Viaggiatreno's `partenze` endpoint expects,
 * anchored to the Europe/Rome timezone regardless of server timezone.
 */
export function formatViaggiatrenoDate(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Rome',
    weekday: 'short',
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZoneName: 'shortOffset',
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';

  // Convert e.g. "GMT+1" or "GMT+2" into "GMT+0100" / "GMT+0200"
  const tzRaw = get('timeZoneName');
  const tzMatch = tzRaw.match(/GMT([+-])(\d{1,2})(?::?(\d{2}))?/);
  const tzFormatted = tzMatch
    ? `GMT${tzMatch[1]}${tzMatch[2].padStart(2, '0')}${tzMatch[3] ?? '00'}`
    : 'GMT+0100';

  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('weekday')} ${get('month')} ${get('day')} ${get('year')} ${hour}:${get('minute')}:${get('second')} ${tzFormatted}`;
}

function addMinutesToHHMM(hhmm: string, minutesToAdd: number): string {
  const [hStr, mStr] = hhmm.split(':');
  const total = (Number(hStr) * 60 + Number(mStr) + minutesToAdd) % (24 * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function inferLineBadge(destination: string, category: string): string {
  const dest = destination.toUpperCase();
  if (
    dest.includes('FRASCATI') ||
    dest.includes('ALBANO') ||
    dest.includes('VELLETRI')
  ) {
    return 'FL4';
  }
  if (
    dest.includes('CASSINO') ||
    dest.includes('FROSINONE') ||
    dest.includes('COLLEFERRO') ||
    dest.includes('ROCCASECCA')
  ) {
    return 'FL6';
  }
  if (category === 'RV') return 'RV';
  return 'FL4/FL6';
}

function estimateTravelMinutes(category: string): number {
  return category === 'RV' ? 12 : 15;
}

function normalizeDeparture(
  raw: ViaggiatrenoDepartureRaw,
  direction: Direction
): TrainDeparture {
  const category = (raw.categoriaDescrizione || raw.categoria || 'REG').trim();
  const destination = (raw.destinazione || '').trim();
  const departureTime = (raw.compOrarioPartenza || '--:--').trim();
  const delayMinutes = Math.max(0, raw.ritardo ?? 0);
  const isCancelled = raw.provvedimento === 1;

  const effectivePlatform = raw.binarioEffettivoPartenzaDescrizione?.trim() || null;
  const programmedPlatform =
    raw.binarioProgrammatoPartenzaDescrizione?.trim() || null;
  const platform = effectivePlatform || programmedPlatform;
  const isProgrammedPlatform = !effectivePlatform && Boolean(programmedPlatform);

  const durationMinutes = estimateTravelMinutes(category);
  const estimatedArrivalTime =
    departureTime !== '--:--'
      ? addMinutesToHHMM(departureTime, durationMinutes + delayMinutes)
      : '--:--';

  let status: TrainDeparture['status'] = 'on-time';
  let statusLabel = 'In orario';

  if (isCancelled) {
    status = 'cancelled';
    statusLabel = 'Soppresso';
  } else if (delayMinutes > 0) {
    status = 'delayed';
    statusLabel = `Ritardo +${delayMinutes}'`;
  } else if (raw.inStazione) {
    status = 'in-station';
    statusLabel = 'In stazione';
  } else if (raw.nonPartito) {
    status = 'not-departed';
    statusLabel = 'Programmato';
  }

  return {
    id: `${raw.numeroTreno}-${raw.orarioPartenza ?? departureTime}`,
    trainNumber: raw.compNumeroTreno?.trim() || `${category} ${raw.numeroTreno}`,
    category,
    lineBadge:
      direction === 'ciampino-termini'
        ? category === 'RV'
          ? 'RV'
          : 'FL4/FL6'
        : inferLineBadge(destination, category),
    destination:
      direction === 'ciampino-termini' ? 'Roma Termini' : destination,
    departureTime,
    departureTimestamp: raw.orarioPartenza ?? 0,
    estimatedArrivalTime,
    durationMinutes,
    delayMinutes,
    platform,
    isProgrammedPlatform,
    status,
    statusLabel,
    isLive: true,
  };
}

export async function fetchLiveTrains(
  direction: Direction
): Promise<TrainsApiResponse> {
  const isFromCiampino = direction === 'ciampino-termini';
  const station = isFromCiampino ? STATIONS.CIAMPINO : STATIONS.ROMA_TERMINI;
  const targetName = isFromCiampino ? 'Roma Termini' : 'Ciampino';

  const vtDate = encodeURIComponent(formatViaggiatrenoDate(new Date()));
  const url = `http://www.viaggiatreno.it/infomobilita/resteasy/viaggiatreno/partenze/${station.code}/${vtDate}`;

  const response = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      Accept: 'application/json, text/plain, */*',
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Viaggiatreno responded with HTTP ${response.status}`);
  }

  const data = (await response.json()) as ViaggiatrenoDepartureRaw[];
  if (!Array.isArray(data)) {
    throw new Error('Unexpected Viaggiatreno payload');
  }

  const filtered = data.filter((item) => {
    const dest = (item.destinazione || '').trim().toUpperCase();
    if (isFromCiampino) {
      return dest === 'ROMA TERMINI';
    }
    return (
      CIAMPINO_CORRIDOR_DESTINATIONS.has(dest) ||
      dest.startsWith('COLLEFERRO') ||
      dest.startsWith('ALBANO')
    );
  });

  const trains = filtered
    .map((item) => normalizeDeparture(item, direction))
    .sort((a, b) => a.departureTimestamp - b.departureTimestamp);

  return {
    direction,
    stationName: station.name,
    stationCode: station.code,
    targetName,
    updatedAt: new Date().toISOString(),
    source: 'live',
    trains,
  };
}
