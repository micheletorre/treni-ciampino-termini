import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Clock,
  Download,
  RefreshCw,
  TrainFront,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  getMinutesUntilDeparture,
  loadTrains,
} from './services/trainsService';
import type { Direction, TrainDeparture, TrainsResponse } from './types/trains';

type LineFilter = 'ALL' | 'FL4' | 'FL6' | 'RV';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DIRECTION_STORAGE_KEY = 'ciampino_termini_direction';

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

export function App() {
  const [direction, setDirection] = useState<Direction>(() => {
    const saved = localStorage.getItem(DIRECTION_STORAGE_KEY);
    return saved === 'termini-ciampino' ? 'termini-ciampino' : 'ciampino-termini';
  });
  const [data, setData] = useState<TrainsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [lineFilter, setLineFilter] = useState<LineFilter>('ALL');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const fetchData = useCallback(async (dir: Direction) => {
    setLoading(true);
    const result = await loadTrains(dir);
    setData(result);
    setNowMs(Date.now());
    setLoading(false);
  }, []);

  useEffect(() => {
    localStorage.setItem(DIRECTION_STORAGE_KEY, direction);
    void fetchData(direction);
  }, [direction, fetchData]);

  // Auto-refresh every 45s & tick countdown every 20s
  useEffect(() => {
    const tickId = window.setInterval(() => setNowMs(Date.now()), 20_000);
    const refreshId = window.setInterval(() => {
      void fetchData(direction);
    }, 45_000);

    return () => {
      window.clearInterval(tickId);
      window.clearInterval(refreshId);
    };
  }, [direction, fetchData]);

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

  const toggleDirection = () => {
    setDirection((prev) =>
      prev === 'ciampino-termini' ? 'termini-ciampino' : 'ciampino-termini'
    );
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

  const fromLabel =
    direction === 'ciampino-termini' ? 'Ciampino' : 'Roma Termini';
  const toLabel =
    direction === 'ciampino-termini' ? 'Roma Termini' : 'Ciampino';

  const updatedLabel = data
    ? new Intl.DateTimeFormat('it-IT', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(data.updatedAt))
    : '--:--';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <TrainFront size={20} />
          </div>
          <div>
            <h1>Ciampino ⇄ Termini</h1>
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
          onClick={() => void fetchData(direction)}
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

      <section className="direction-card" aria-label="Direzione tratta">
        <div className="station-box">
          <span className="station-label">Partenza</span>
          <span className="station-name">{fromLabel}</span>
        </div>

        <button
          type="button"
          className="swap-btn"
          onClick={toggleDirection}
          aria-label="Inverti direzione"
          title="Inverti direzione"
        >
          <ArrowLeftRight size={18} />
        </button>

        <div className="station-box right">
          <span className="station-label">Arrivo</span>
          <span className="station-name">{toLabel}</span>
        </div>
      </section>

      {nextTrain && (
        <section className="hero-card" aria-label="Prossimo treno">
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
          </div>

          <div className="hero-meta">
            <span className={getStatusChipClass(nextTrain.status)}>
              {nextTrain.statusLabel}
            </span>
            <span className="chip platform">
              {nextTrain.platform
                ? `Binario ${nextTrain.platform}${nextTrain.isProgrammedPlatform ? ' (prog.)' : ''}`
                : 'Binario n.d.'}
            </span>
            <span className="chip">
              {nextTrain.trainNumber} · {nextTrain.lineBadge}
            </span>
            {direction === 'termini-ciampino' && (
              <span className="chip">Dir. {nextTrain.destination}</span>
            )}
          </div>
        </section>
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
              ? 'Caricamento partenze in corso...'
              : 'Nessun treno trovato per i filtri selezionati.'}
          </div>
        ) : (
          upcomingList.map((train) => (
            <article
              key={train.id}
              className={`train-row ${train.status === 'cancelled' ? 'cancelled' : ''}`}
            >
              <div className="train-row-main">
                <div className="train-time-group">
                  <span className="train-time">{train.departureTime}</span>
                  <span className="train-arrival">
                    → {train.estimatedArrivalTime}
                  </span>
                </div>

                <div className="hero-meta">
                  <span className={getStatusChipClass(train.status)}>
                    {train.statusLabel}
                  </span>
                  <span className="chip platform">
                    {train.platform ? `Bin. ${train.platform}` : 'Bin. --'}
                  </span>
                </div>
              </div>

              <div className="train-row-sub">
                <div className="train-id">
                  <span className="line-tag">{train.lineBadge}</span>
                  <span>{train.trainNumber}</span>
                  {direction === 'termini-ciampino' && (
                    <span>· Dir. {train.destination}</span>
                  )}
                </div>
                <span className="train-arrival">
                  {formatCountdown(getMinutesUntilDeparture(train, nowMs))}
                </span>
              </div>
            </article>
          ))
        )}
      </section>

      <footer className="footer-note">
        Dati live da Viaggiatreno con fallback orario offline locale.
      </footer>
    </div>
  );
}

export default App;
