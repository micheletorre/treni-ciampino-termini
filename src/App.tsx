import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronRight,
  Clock,
  Download,
  MapPin,
  RefreshCw,
  TrainFront,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  getMinutesUntilDeparture,
  loadTrains,
} from './services/trainsService';
import {
  STATIONS,
  type StationId,
  type TrainDeparture,
  type TrainsResponse,
} from './types/trains';

type LineFilter = 'ALL' | 'FL4' | 'FL6' | 'RV';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const ROUTE_STORAGE_KEY = 'treni_route_v2';
const STATION_LIST: StationId[] = ['ciampino', 'frascati', 'termini'];

function formatCountdown(minutes: number): string {
  if (minutes <= 0) return 'In partenza';
  if (minutes === 1) return 'Tra 1 min';
  if (minutes < 60) return `Tra ${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `Tra ${h}h` : `Tra ${h}h ${m}m`;
}

function getStatusChipClass(status: TrainDeparture['status']): string {
  if (status === 'cancelled') return 'chip cancelled';
  if (status === 'delayed') return 'chip delayed';
  if (status === 'on-time' || status === 'in-station') return 'chip on-time';
  return 'chip';
}

function getTripStatusClass(tripStatus: TrainDeparture['tripStatus']): string {
  if (tripStatus === 'cancelled') return 'chip cancelled';
  if (tripStatus === 'arrived') return 'chip on-time';
  if (tripStatus === 'in-transit') return 'chip platform';
  return 'chip';
}

function getBinClass(platform: string | null, isProgrammed: boolean): string {
  if (!platform) return 'empty-bin';
  return isProgrammed ? 'prog-bin' : 'live-bin';
}

function loadInitialRoute(): { from: StationId; to: StationId } {
  try {
    const raw = localStorage.getItem(ROUTE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { from?: StationId; to?: StationId };
      if (
        parsed.from &&
        parsed.to &&
        STATION_LIST.includes(parsed.from) &&
        STATION_LIST.includes(parsed.to) &&
        parsed.from !== parsed.to
      ) {
        return { from: parsed.from, to: parsed.to };
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { from: 'ciampino', to: 'termini' };
}

export function App() {
  const [route, setRoute] = useState<{ from: StationId; to: StationId }>(
    loadInitialRoute
  );
  const [data, setData] = useState<TrainsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [lineFilter, setLineFilter] = useState<LineFilter>('ALL');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [selectedTrain, setSelectedTrain] = useState<TrainDeparture | null>(null);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const fetchData = useCallback(async (from: StationId, to: StationId) => {
    setLoading(true);
    const result = await loadTrains(from, to);
    setData(result);
    setNowMs(Date.now());
    setLoading(false);
  }, []);

  useEffect(() => {
    localStorage.setItem(ROUTE_STORAGE_KEY, JSON.stringify(route));
    setSelectedTrain(null);
    void fetchData(route.from, route.to);
  }, [route, fetchData]);

  // Auto-refresh every 45s & tick countdown every 20s
  useEffect(() => {
    const tickId = window.setInterval(() => setNowMs(Date.now()), 20_000);
    const refreshId = window.setInterval(() => {
      void fetchData(route.from, route.to);
    }, 45_000);

    return () => {
      window.clearInterval(tickId);
      window.clearInterval(refreshId);
    };
  }, [route.from, route.to, fetchData]);

  // Keep selected train synced when data refreshes
  useEffect(() => {
    if (!selectedTrain || !data) return;
    const updated = data.trains.find((t) => t.id === selectedTrain.id);
    if (updated) {
      setSelectedTrain(updated);
    }
  }, [data, selectedTrain]);

  // Close modal with Escape key
  useEffect(() => {
    if (!selectedTrain) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedTrain(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedTrain]);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () =>
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const swapStations = () => {
    setRoute((prev) => ({ from: prev.to, to: prev.from }));
  };

  const handleFromChange = (newFrom: StationId) => {
    setRoute((prev) => ({
      from: newFrom,
      to: newFrom === prev.to ? prev.from : prev.to,
    }));
  };

  const handleToChange = (newTo: StationId) => {
    setRoute((prev) => ({
      from: newTo === prev.from ? prev.to : prev.from,
      to: newTo,
    }));
  };

  const filteredTrains = useMemo(() => {
    if (!data) return [];
    if (lineFilter === 'ALL') return data.trains;
    return data.trains.filter((t) => t.lineBadge.includes(lineFilter));
  }, [data, lineFilter]);

  const nextTrain = useMemo(() => {
    return (
      filteredTrains.find(
        (t) =>
          t.status !== 'cancelled' &&
          getMinutesUntilDeparture(t, nowMs) >= -1
      ) ?? null
    );
  }, [filteredTrains, nowMs]);

  const upcomingList = useMemo(() => {
    if (!nextTrain) return filteredTrains;
    return filteredTrains.filter((t) => t.id !== nextTrain.id);
  }, [filteredTrains, nextTrain]);

  const updatedLabel = data
    ? new Intl.DateTimeFormat('it-IT', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(data.updatedAt))
    : '--:--';

  const showDestinationHint =
    route.to === 'ciampino' || route.from === 'frascati';

  const fromCode = STATIONS[route.from].code;
  const toCode = STATIONS[route.to].code;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <TrainFront size={20} />
          </div>
          <div>
            <h1>
              {STATIONS[route.from].shortName} ⇄ {STATIONS[route.to].shortName}
            </h1>
            <div className="brand-sub">
              {data?.source === 'live' && (
                <span className="status-pill live">
                  <Wifi size={12} /> Live Viaggiatreno
                </span>
              )}
              {data?.source === 'cache' && (
                <span className="status-pill cache">
                  <Clock size={12} /> Cache recente
                </span>
              )}
              {data?.source === 'fallback' && (
                <span className="status-pill fallback">
                  <WifiOff size={12} /> Offline · Programmato
                </span>
              )}
              <span>Agg. {updatedLabel}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="icon-btn"
          onClick={() => void fetchData(route.from, route.to)}
          disabled={loading}
          aria-label="Aggiorna orari"
        >
          <RefreshCw size={16} className={loading ? 'spin' : ''} />
          <span>Aggiorna</span>
        </button>
      </header>

      {installPrompt && (
        <div className="install-banner">
          <span>Installa l&apos;app sulla schermata Home per accesso rapido</span>
          <button type="button" className="icon-btn" onClick={handleInstall}>
            <Download size={15} />
            Installa
          </button>
        </div>
      )}

      <section className="direction-card" aria-label="Selezione tratta">
        <div className="station-box">
          <label className="station-label" htmlFor="from-station">
            Partenza ▾
          </label>
          <select
            id="from-station"
            className="station-select"
            value={route.from}
            onChange={(e) => handleFromChange(e.target.value as StationId)}
          >
            {STATION_LIST.map((id) => (
              <option key={id} value={id}>
                {STATIONS[id].name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="swap-btn"
          onClick={swapStations}
          aria-label="Inverti direzione"
          title="Inverti direzione"
        >
          <ArrowLeftRight size={18} />
        </button>

        <div className="station-box right">
          <label className="station-label" htmlFor="to-station">
            ▾ Arrivo
          </label>
          <select
            id="to-station"
            className="station-select right"
            value={route.to}
            onChange={(e) => handleToChange(e.target.value as StationId)}
          >
            {STATION_LIST.map((id) => (
              <option key={id} value={id}>
                {STATIONS[id].name}
              </option>
            ))}
          </select>
        </div>
      </section>

      {nextTrain && (
        <button
          type="button"
          className="hero-card"
          aria-label="Prossimo treno, tocca per dettagli percorso"
          onClick={() => setSelectedTrain(nextTrain)}
        >
          <div className="hero-top">
            <span className="hero-kicker">Prossimo treno</span>
            <span className="countdown-badge">
              {formatCountdown(getMinutesUntilDeparture(nextTrain, nowMs))}
            </span>
          </div>

          <div className="hero-times">
            <div>
              <span className="time-big">{nextTrain.departureTime}</span>
              <span className="time-arrow">
                {' '}
                → {nextTrain.estimatedArrivalTime} ({nextTrain.durationMinutes}&apos;)
              </span>
            </div>
            <ChevronRight size={20} color="#94a3b8" />
          </div>

          <div className="platforms-strip">
            <div className="platform-box">
              <div className="platform-box-label">
                <span>Bin. Partenza</span>
                <strong>{STATIONS[route.from].shortName}</strong>
              </div>
              <span
                className={`bin-badge ${getBinClass(
                  nextTrain.platform,
                  nextTrain.isProgrammedPlatform
                )}`}
              >
                {nextTrain.platform ?? '--'}
              </span>
            </div>

            <div className="platform-box">
              <div className="platform-box-label">
                <span>Bin. Arrivo</span>
                <strong>{STATIONS[route.to].shortName}</strong>
              </div>
              <span
                className={`bin-badge ${getBinClass(
                  nextTrain.arrivalPlatform,
                  nextTrain.isProgrammedArrivalPlatform
                )}`}
              >
                {nextTrain.arrivalPlatform ?? '--'}
              </span>
            </div>
          </div>

          <div className="hero-meta">
            <span className={getStatusChipClass(nextTrain.status)}>
              {nextTrain.statusLabel}
            </span>
            <span className="chip">
              {nextTrain.trainNumber} · {nextTrain.lineBadge}
            </span>
            {showDestinationHint && (
              <span className="chip">Dir. {nextTrain.destination}</span>
            )}
          </div>
        </button>
      )}

      <div className="filters-row">
        <h2 className="section-title">
          Partenze successive ({upcomingList.length})
        </h2>
        <div className="filter-pills" role="group" aria-label="Filtra linea">
          {(['ALL', 'FL4', 'FL6', 'RV'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              className={`filter-pill ${lineFilter === filter ? 'active' : ''}`}
              onClick={() => setLineFilter(filter)}
            >
              {filter === 'ALL' ? 'Tutti' : filter}
            </button>
          ))}
        </div>
      </div>

      <section className="trains-list" aria-label="Elenco partenze">
        {upcomingList.length === 0 && !nextTrain ? (
          <div className="empty-state">
            {loading
              ? 'Verifica fermate e caricamento partenze...'
              : 'Nessun treno trovato che effettua entrambe le fermate.'}
          </div>
        ) : (
          upcomingList.map((train) => (
            <button
              type="button"
              key={train.id}
              className={`train-row ${train.status === 'cancelled' ? 'cancelled' : ''}`}
              onClick={() => setSelectedTrain(train)}
            >
              <div className="train-row-main">
                <div className="train-time-group">
                  <span className="train-time">{train.departureTime}</span>
                  <span className="train-arrival">
                    → {train.estimatedArrivalTime}
                  </span>
                </div>

                <div className="hero-meta">
                  <span
                    className={`bin-badge-sm ${getBinClass(
                      train.platform,
                      train.isProgrammedPlatform
                    )}`}
                    title="Binario di partenza"
                  >
                    P {train.platform ?? '--'}
                  </span>
                  <span
                    className={`bin-badge-sm ${getBinClass(
                      train.arrivalPlatform,
                      train.isProgrammedArrivalPlatform
                    )}`}
                    title="Binario di arrivo"
                  >
                    A {train.arrivalPlatform ?? '--'}
                  </span>
                  <span className={getStatusChipClass(train.status)}>
                    {train.statusLabel}
                  </span>
                </div>
              </div>

              <div className="train-row-sub">
                <div className="train-id">
                  <span className="line-tag">{train.lineBadge}</span>
                  <span>{train.trainNumber}</span>
                  {showDestinationHint && (
                    <span>· Dir. {train.destination}</span>
                  )}
                </div>
                <span className="train-arrival">
                  {formatCountdown(getMinutesUntilDeparture(train, nowMs))} ›
                </span>
              </div>
            </button>
          ))
        )}
      </section>

      <footer className="footer-note">
        Badge giallo: binario confermato · Badge blu: binario programmato.
      </footer>

      {selectedTrain && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedTrain(null)}
          role="presentation"
        >
          <div
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-train-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2 id="modal-train-title" className="modal-title">
                  <span>{selectedTrain.trainNumber}</span>
                  <span className="line-tag">{selectedTrain.lineBadge}</span>
                  <span className={getTripStatusClass(selectedTrain.tripStatus)}>
                    {selectedTrain.tripStatusLabel}
                  </span>
                </h2>
                <div className="modal-sub">
                  <span className={getStatusChipClass(selectedTrain.status)}>
                    {selectedTrain.statusLabel}
                  </span>
                  <span>
                    {STATIONS[route.from].name} → {STATIONS[route.to].name}
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setSelectedTrain(null)}
                aria-label="Chiudi dettaglio"
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              <div className="platforms-strip">
                <div className="platform-box">
                  <div className="platform-box-label">
                    <span>Bin. Partenza</span>
                    <strong>{STATIONS[route.from].shortName}</strong>
                  </div>
                  <span
                    className={`bin-badge ${getBinClass(
                      selectedTrain.platform,
                      selectedTrain.isProgrammedPlatform
                    )}`}
                  >
                    {selectedTrain.platform ?? '--'}
                  </span>
                </div>

                <div className="platform-box">
                  <div className="platform-box-label">
                    <span>Bin. Arrivo</span>
                    <strong>{STATIONS[route.to].shortName}</strong>
                  </div>
                  <span
                    className={`bin-badge ${getBinClass(
                      selectedTrain.arrivalPlatform,
                      selectedTrain.isProgrammedArrivalPlatform
                    )}`}
                  >
                    {selectedTrain.arrivalPlatform ?? '--'}
                  </span>
                </div>
              </div>

              {selectedTrain.currentStation && (
                <div className="current-banner">
                  <MapPin size={16} />
                  <span>
                    Ultimo rilevamento: <strong>{selectedTrain.currentStation}</strong>
                    {selectedTrain.lastDetectionTime
                      ? ` alle ${selectedTrain.lastDetectionTime}`
                      : ''}
                  </span>
                </div>
              )}

              <div>
                <h3 className="section-title" style={{ marginBottom: 12 }}>
                  Fermate del percorso ({selectedTrain.stops.length})
                </h3>
                <div className="timeline">
                  {selectedTrain.stops.map((stop, idx) => {
                    const isOriginStop = stop.stationId === fromCode;
                    const isTargetStop = stop.stationId === toCode;
                    const isEndpoint = isOriginStop || isTargetStop;
                    return (
                      <div
                        key={`${stop.stationId}-${idx}`}
                        className={[
                          'timeline-item',
                          stop.isPassed ? 'passed' : '',
                          stop.isCurrent ? 'current' : '',
                          isEndpoint ? 'route-endpoint' : '',
                          stop.isSuppressed ? 'suppressed' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <div className="timeline-rail">
                          <span className="timeline-dot" />
                          <span className="timeline-line" />
                        </div>

                        <div className="timeline-content">
                          <div>
                            <div className="timeline-station">
                              <span>{stop.stationName}</span>
                              {stop.isCurrent && (
                                <span className="bin-badge-sm live-bin">
                                  Attuale
                                </span>
                              )}
                              {isOriginStop && (
                                <span className="line-tag">Partenza</span>
                              )}
                              {isTargetStop && (
                                <span className="line-tag">Arrivo</span>
                              )}
                            </div>

                            <div className="timeline-times">
                              <span>Prev. {stop.plannedTime}</span>
                              {stop.actualTime && (
                                <span
                                  className={`actual-time ${
                                    stop.delayMinutes > 0 ? 'late' : ''
                                  }`}
                                >
                                  Reale {stop.actualTime}
                                  {stop.delayMinutes > 0
                                    ? ` (+${stop.delayMinutes}')`
                                    : ''}
                                </span>
                              )}
                              {stop.isSuppressed && <span>Fermata soppressa</span>}
                            </div>
                          </div>

                          {stop.platform && (
                            <span className="bin-badge-sm prog-bin">
                              Bin. {stop.platform}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
