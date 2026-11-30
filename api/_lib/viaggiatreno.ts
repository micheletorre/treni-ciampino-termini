export type StationId = 'ciampino' | 'termini' | 'frascati';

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
  departureTime: string; // HH:mm in Europe/Rome
  departureTimestamp: number;
  estimatedArrivalTime: string; // HH:mm in Europe/Rome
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
  codOrigine?: string | null;
  dataPartenzaTreno?: number | null;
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

interface ViaggiatrenoFermataRaw {
  id: string;
  stazione: string;
  programmata?: number | null;
  effettiva?: number | null;
  ritardo?: number | null;
  binarioProgrammatoPartenzaDescrizione?: string | null;
  binarioEffettivoPartenzaDescrizione?: string | null;
  binarioProgrammatoArrivoDescrizione?: string | null;
  binarioEffettivoArrivoDescrizione?: string | null;
  tipoFermata?: string | null;
  actualFermataType?: number | null;
}

interface ViaggiatrenoDetailRaw {
  numeroTreno: number;
  stazioneUltimoRilevamento?: string | null;
  oraUltimoRilevamento?: number | null;
  ritardo?: number | null;
  nonPartito?: boolean;
  arrivato?: boolean;
  provvedimento?: number;
  fermate?: ViaggiatrenoFermataRaw[] | null;
}

const VT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
};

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

function formatEpochToRomeHHMM(epochMs: number | null | undefined): string {
  if (!epochMs) return '--:--';
  return new Intl.DateTimeFormat('it-IT', {
    timeZone: 'Europe/Rome',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(epochMs));
}

function addMinutesToHHMM(hhmm: string, minutesToAdd: number): string {
  if (hhmm === '--:--') return '--:--';
  const [hStr, mStr] = hhmm.split(':');
  const total = (Number(hStr) * 60 + Number(mStr) + minutesToAdd) % (24 * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function inferLineBadge(
  destination: string,
  category: string,
  from: StationId,
  to: StationId
): string {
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

function isCandidateForRoute(
  raw: ViaggiatrenoDepartureRaw,
  from: StationId,
  to: StationId
): boolean {
  const category = (raw.categoriaDescrizione || raw.categoria || '').trim().toUpperCase();
  // Exclude high-speed / Intercity / long-distance trains that do not serve local commuter stops
  if (['FR', 'FA', 'FB', 'IC', 'ICN', 'EC', 'EN', 'ES'].includes(category)) {
    return false;
  }

  const dest = (raw.destinazione || '').trim().toUpperCase();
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

async function fetchTrainDetail(
  raw: ViaggiatrenoDepartureRaw
): Promise<ViaggiatrenoDetailRaw | null> {
  if (!raw.codOrigine || !raw.dataPartenzaTreno) return null;
  const url = `http://www.viaggiatreno.it/infomobilita/resteasy/viaggiatreno/andamentoTreno/${encodeURIComponent(
    raw.codOrigine
  )}/${raw.numeroTreno}/${raw.dataPartenzaTreno}`;

  try {
    const res = await fetch(url, {
      headers: VT_HEADERS,
      signal: AbortSignal.timeout(5500),
    });
    if (!res.ok) return null;
    return (await res.json()) as ViaggiatrenoDetailRaw;
  } catch {
    return null;
  }
}

function normalizeStop(
  f: ViaggiatrenoFermataRaw,
  lastStation: string | null
): TrainStop {
  const stopType =
    f.tipoFermata === 'P' || f.tipoFermata === 'A' ? f.tipoFermata : 'F';
  const platform =
    f.binarioEffettivoPartenzaDescrizione?.trim() ||
    f.binarioEffettivoArrivoDescrizione?.trim() ||
    f.binarioProgrammatoPartenzaDescrizione?.trim() ||
    f.binarioProgrammatoArrivoDescrizione?.trim() ||
    null;

  const isCurrent = Boolean(
    lastStation &&
      f.stazione.trim().toUpperCase() === lastStation.trim().toUpperCase()
  );

  return {
    stationId: f.id,
    stationName: f.stazione.trim(),
    plannedTime: formatEpochToRomeHHMM(f.programmata),
    actualTime: f.effettiva ? formatEpochToRomeHHMM(f.effettiva) : null,
    delayMinutes: f.ritardo ?? 0,
    platform,
    isPassed: Boolean(f.effettiva),
    isSuppressed: f.actualFermataType === 3,
    isCurrent,
    stopType,
  };
}

function buildTrainFromDetail(
  raw: ViaggiatrenoDepartureRaw,
  detail: ViaggiatrenoDetailRaw,
  from: StationId,
  to: StationId
): TrainDeparture | null {
  const fermate = detail.fermate;
  if (!Array.isArray(fermate) || fermate.length === 0) return null;

  const fromCode = STATIONS[from].code;
  const toCode = STATIONS[to].code;

  const fromIdx = fermate.findIndex(
    (f) => f.id === fromCode && f.actualFermataType !== 3
  );
  const toIdx = fermate.findIndex(
    (f) => f.id === toCode && f.actualFermataType !== 3
  );

  // Strict check: train must stop at BOTH stations in the exact requested order
  if (fromIdx === -1 || toIdx === -1 || fromIdx >= toIdx) {
    return null;
  }

  const fromStop = fermate[fromIdx];
  const toStop = fermate[toIdx];

  const category = (raw.categoriaDescrizione || raw.categoria || 'REG').trim();
  const rawDest = (raw.destinazione || '').trim();
  const delayMinutes = Math.max(0, detail.ritardo ?? raw.ritardo ?? 0);
  const isCancelled = (detail.provvedimento ?? raw.provvedimento) === 1;

  const departureTimestamp = fromStop.programmata ?? raw.orarioPartenza ?? 0;
  const departureTime =
    fromStop.programmata
      ? formatEpochToRomeHHMM(fromStop.programmata)
      : (raw.compOrarioPartenza || '--:--').trim();

  const plannedArrivalMs = toStop.programmata ?? 0;
  const durationMinutes =
    departureTimestamp && plannedArrivalMs
      ? Math.max(1, Math.round((plannedArrivalMs - departureTimestamp) / 60000))
      : 15;

  const estimatedArrivalTime = plannedArrivalMs
    ? formatEpochToRomeHHMM(plannedArrivalMs + delayMinutes * 60000)
    : addMinutesToHHMM(departureTime, durationMinutes + delayMinutes);

  const effDepPlat =
    fromStop.binarioEffettivoPartenzaDescrizione?.trim() ||
    raw.binarioEffettivoPartenzaDescrizione?.trim() ||
    null;
  const progDepPlat =
    fromStop.binarioProgrammatoPartenzaDescrizione?.trim() ||
    raw.binarioProgrammatoPartenzaDescrizione?.trim() ||
    null;
  const platform = effDepPlat || progDepPlat;
  const isProgrammedPlatform = !effDepPlat && Boolean(progDepPlat);

  const effArrPlat =
    toStop.binarioEffettivoArrivoDescrizione?.trim() ||
    toStop.binarioEffettivoPartenzaDescrizione?.trim() ||
    null;
  const progArrPlat =
    toStop.binarioProgrammatoArrivoDescrizione?.trim() ||
    toStop.binarioProgrammatoPartenzaDescrizione?.trim() ||
    null;
  const arrivalPlatform = effArrPlat || progArrPlat;
  const isProgrammedArrivalPlatform = !effArrPlat && Boolean(progArrPlat);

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
  } else if (detail.nonPartito ?? raw.nonPartito) {
    status = 'not-departed';
    statusLabel = 'Programmato';
  }

  let tripStatus: TrainDeparture['tripStatus'] = 'in-transit';
  let tripStatusLabel = 'In viaggio';
  if (isCancelled) {
    tripStatus = 'cancelled';
    tripStatusLabel = 'Soppresso';
  } else if (detail.arrivato) {
    tripStatus = 'arrived';
    tripStatusLabel = 'Arrivato';
  } else if (detail.nonPartito) {
    tripStatus = 'not-departed';
    tripStatusLabel = 'Non partito';
  }

  const currentStation = detail.stazioneUltimoRilevamento?.trim() || null;
  const lastDetectionTime = detail.oraUltimoRilevamento
    ? formatEpochToRomeHHMM(detail.oraUltimoRilevamento)
    : null;

  return {
    id: `${raw.numeroTreno}-${departureTimestamp || departureTime}`,
    trainNumber: raw.compNumeroTreno?.trim() || `${category} ${raw.numeroTreno}`,
    category,
    lineBadge: inferLineBadge(rawDest, category, from, to),
    destination: rawDest || STATIONS[to].name,
    departureTime,
    departureTimestamp,
    estimatedArrivalTime,
    durationMinutes,
    delayMinutes,
    platform,
    isProgrammedPlatform,
    arrivalPlatform,
    isProgrammedArrivalPlatform,
    status,
    statusLabel,
    tripStatus,
    tripStatusLabel,
    currentStation,
    lastDetectionTime,
    stops: fermate.map((f) => normalizeStop(f, currentStation)),
    isLive: true,
  };
}

export function parseRouteParams(
  fromParam: string | string[] | undefined,
  toParam: string | string[] | undefined,
  directionParam?: string | string[] | undefined
): { from: StationId; to: StationId } {
  const validIds: StationId[] = ['ciampino', 'termini', 'frascati'];
  const f =
    typeof fromParam === 'string' && validIds.includes(fromParam as StationId)
      ? (fromParam as StationId)
      : null;
  const t =
    typeof toParam === 'string' && validIds.includes(toParam as StationId)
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
    headers: VT_HEADERS,
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Viaggiatreno responded with HTTP ${response.status}`);
  }

  const data = (await response.json()) as ViaggiatrenoDepartureRaw[];
  if (!Array.isArray(data)) {
    throw new Error('Unexpected Viaggiatreno payload');
  }

  const candidates = data
    .filter((item) => isCandidateForRoute(item, from, to))
    .slice(0, 16);

  const details = await Promise.all(candidates.map(fetchTrainDetail));

  const trains: TrainDeparture[] = [];
  for (let i = 0; i < candidates.length; i++) {
    const detail = details[i];
    if (!detail) continue;
    const normalized = buildTrainFromDetail(candidates[i], detail, from, to);
    if (normalized) {
      trains.push(normalized);
    }
  }

  trains.sort((a, b) => a.departureTimestamp - b.departureTimestamp);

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
