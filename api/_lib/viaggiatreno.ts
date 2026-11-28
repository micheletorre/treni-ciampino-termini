export type StationId = 'ciampino' | 'termini' | 'frascati';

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
  from: StationId;
  to: StationId;
  stationName: string;
  stationCode: string;
  targetName: string;
  updatedAt: string;
  source: 'live' | 'fallback';
  trains: TrainDeparture[];
}

export const STATIONS: Record<StationId, { id: StationId; code: string; name: string }> = {
  ciampino: { id: 'ciampino', code: 'S08650', name: 'Ciampino' },
  termini: { id: 'termini', code: 'S08409', name: 'Roma Termini' },
  frascati: { id: 'frascati', code: 'S08751', name: 'Frascati' },
};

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

function inferLineBadge(destination: string, category: string, from: StationId, to: StationId): string {
  if (from === 'frascati' || to === 'frascati') {
    return 'FL4';
  }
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

function estimateTravelMinutes(from: StationId, to: StationId, category: string): number {
  if ((from === 'frascati' && to === 'termini') || (from === 'termini' && to === 'frascati')) {
    return 29;
  }
  if ((from === 'frascati' && to === 'ciampino') || (from === 'ciampino' && to === 'frascati')) {
    return 14;
  }
  return category === 'RV' ? 12 : 15;
}

function matchesRoute(destinationRaw: string, from: StationId, to: StationId): boolean {
  const dest = destinationRaw.trim().toUpperCase();
  if (from === 'ciampino' && to === 'termini') {
    return dest === 'ROMA TERMINI';
  }
  if (from === 'termini' && to === 'ciampino') {
    return (
      CIAMPINO_CORRIDOR_DESTINATIONS.has(dest) ||
      dest.startsWith('COLLEFERRO') ||
      dest.startsWith('ALBANO')
    );
  }
  if (from === 'frascati' && to === 'termini') {
    return dest === 'ROMA TERMINI';
  }
  if (from === 'frascati' && to === 'ciampino') {
    return dest === 'ROMA TERMINI' || dest === 'CIAMPINO';
  }
  if ((from === 'termini' || from === 'ciampino') && to === 'frascati') {
    return dest === 'FRASCATI';
  }
  return false;
}

function normalizeDeparture(
  raw: ViaggiatrenoDepartureRaw,
  from: StationId,
  to: StationId
): TrainDeparture {
  const category = (raw.categoriaDescrizione || raw.categoria || 'REG').trim();
  const rawDest = (raw.destinazione || '').trim();
  const departureTime = (raw.compOrarioPartenza || '--:--').trim();
  const delayMinutes = Math.max(0, raw.ritardo ?? 0);
  const isCancelled = raw.provvedimento === 1;

  const effectivePlatform = raw.binarioEffettivoPartenzaDescrizione?.trim() || null;
  const programmedPlatform =
    raw.binarioProgrammatoPartenzaDescrizione?.trim() || null;
  const platform = effectivePlatform || programmedPlatform;
  const isProgrammedPlatform = !effectivePlatform && Boolean(programmedPlatform);

  const durationMinutes = estimateTravelMinutes(from, to, category);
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
    lineBadge: inferLineBadge(rawDest, category, from, to),
    destination: rawDest || STATIONS[to].name,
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

export function parseRouteParams(
  fromParam: string | string[] | undefined,
  toParam: string | string[] | undefined,
  directionParam?: string | string[] | undefined
): { from: StationId; to: StationId } {
  const validIds: StationId[] = ['ciampino', 'termini', 'frascati'];
  const f = typeof fromParam === 'string' && validIds.includes(fromParam as StationId)
    ? (fromParam as StationId)
    : null;
  const t = typeof toParam === 'string' && validIds.includes(toParam as StationId)
    ? (toParam as StationId)
    : null;

  if (f && t && f !== t) {
    return { from: f, to: t };
  }

  if (directionParam === 'termini-ciampino') {
    return { from: 'termini', to: 'ciampino' };
  }
  return { from: 'ciampino', to: 'termini' };
}

export async function fetchLiveTrains(
  from: StationId,
  to: StationId
): Promise<TrainsApiResponse> {
  const station = STATIONS[from];
  const target = STATIONS[to];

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

  const filtered = data.filter((item) =>
    matchesRoute(item.destinazione || '', from, to)
  );

  const trains = filtered
    .map((item) => normalizeDeparture(item, from, to))
    .sort((a, b) => a.departureTimestamp - b.departureTimestamp);

  return {
    from,
    to,
    stationName: station.name,
    stationCode: station.code,
    targetName: target.name,
    updatedAt: new Date().toISOString(),
    source: 'live',
    trains,
  };
}
