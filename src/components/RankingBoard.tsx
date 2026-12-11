import { memo, useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  Flame,
  Maximize2,
  Minimize2,
  QrCode,
  RefreshCw,
  Users,
  X,
} from 'lucide-react';
import { MURPH_MODES, MURPH_MODE_LIST } from '../data/workouts';
import { useRealtimeRanking } from '../hooks/useRealtimeRanking';
import { useWakeLock } from '../hooks/useWakeLock';
import { formatDuration } from '../lib/time';
import type { MurphModeId, MurphSessionRecord } from '../types/murph';
import { EchoLogo } from './EchoLogo';

function getAthleteAccessUrl(): string {
  if (typeof window === 'undefined') return '';
  const { origin, pathname } = window.location;
  const cleanedPath = pathname.replace(/\/ranking\/?$/i, '/');
  return `${origin}${cleanedPath.endsWith('/') ? cleanedPath : `${cleanedPath}/`}`;
}

function formatShortUrl(url: string): string {
  return url.replace(/^https?:\/\//i, '').replace(/\/$/, '');
}

export function RankingBoard() {
  useWakeLock(true);

  const [modeFilter, setModeFilter] = useState<MurphModeId | 'all'>('all');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const athleteUrl = useMemo(() => getAthleteAccessUrl(), []);
  const shortUrl = useMemo(() => formatShortUrl(athleteUrl), [athleteUrl]);

  const {
    sessions,
    counts,
    loading,
    error,
    connectionStatus,
    nowMs,
    refresh,
  } = useRealtimeRanking(modeFilter);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && qrModalOpen) {
        setQrModalOpen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [qrModalOpen]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if blocked by browser policy
    }
  };

  const useTwoColGrid = sessions.length >= 5;

  return (
    <div className="flex min-h-dvh flex-col bg-[#09090B] text-[#FAFAFA]">
      <a
        href="#ranking-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#F5C518] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#09090B]"
      >
        Pular para o ranking
      </a>

      {/* Coach TV Broadcast Header */}
      <header className="scoreboard-grid sticky top-0 z-30 border-b border-[#2A2A32] bg-[#09090B]/95 backdrop-blur-md">
        <div className="mx-auto w-full max-w-[1680px] px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Left: Echo Box Brand + Live Status */}
            <div className="flex items-center gap-3.5">
              <EchoLogo size="lg" />
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    translate="no"
                    className="text-xs font-extrabold tracking-[0.18em] text-[#F5C518]"
                  >
                    ECHO BOX • MURPH 2026
                  </span>
                  <LiveStatusPill status={connectionStatus} />
                </div>
                <h1 className="font-display mt-0.5 text-3xl leading-none font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                  RANKING AO VIVO
                </h1>
              </div>
            </div>

            {/* Right: Counters + Inline Scannable QR Card + TV Controls */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="hidden items-center gap-2 lg:flex">
                <StatBadge
                  icon={<Flame className="h-4 w-4 text-[#F5C518]" aria-hidden="true" />}
                  label="Em treino"
                  value={counts.active}
                  accent="gold"
                />
                <StatBadge
                  icon={<CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />}
                  label="Finalizados"
                  value={counts.completed}
                  accent="emerald"
                />
                <StatBadge
                  icon={<Users className="h-4 w-4 text-[#A1A1AA]" aria-hidden="true" />}
                  label="Atletas"
                  value={counts.total}
                  accent="neutral"
                />
              </div>

              {/* Compact Always-Visible QR Pill on Desktop/TV (clickable to enlarge) */}
              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                className="group flex items-center gap-2.5 rounded-xl border border-[#F5C518]/50 bg-[#141417] p-1.5 pr-3 text-left transition-colors hover:border-[#F5C518] hover:bg-[#1D1D22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
                title="Ampliar QR Code na TV"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white p-1">
                  <QRCodeSVG
                    value={athleteUrl || 'https://echobox.example'}
                    size={36}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#09090B"
                  />
                </span>
                <span className="leading-tight">
                  <span className="block text-xs font-extrabold text-[#F5C518]">
                    QR Code Atletas
                  </span>
                  <span className="block text-[11px] font-medium text-[#A1A1AA]">
                    Ampliar na TV
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => void refresh()}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#2A2A32] bg-[#141417] text-[#A1A1AA] transition-colors hover:border-[#F5C518]/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
                aria-label="Atualizar ranking"
                title="Atualizar agora"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F5C518] px-4 text-xs font-extrabold text-[#09090B] transition-colors hover:bg-[#FFE042] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE042] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B]"
                title={isFullscreen ? 'Sair da tela cheia' : 'Exibir em tela cheia na TV'}
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="h-4 w-4" aria-hidden="true" />
                    <span>Sair TV</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-4 w-4" aria-hidden="true" />
                    <span>Tela Cheia TV</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Filter Strip + Mobile Counters */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrar por modalidade">
              <FilterPill
                active={modeFilter === 'all'}
                onClick={() => setModeFilter('all')}
                label="Todos"
              />
              {MURPH_MODE_LIST.map((mode) => (
                <FilterPill
                  key={mode.id}
                  active={modeFilter === mode.id}
                  onClick={() => setModeFilter(mode.id)}
                  label={mode.shortName}
                />
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs font-bold tabular-nums lg:hidden">
              <span className="text-[#F5C518]">{counts.active} em treino</span>
              <span className="text-emerald-400">{counts.completed} finalizados</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main TV Scoreboard Content */}
      <main
        id="ranking-main"
        className="mx-auto w-full max-w-[1680px] flex-1 px-4 py-6 sm:px-6 lg:px-8"
      >
        {error ? (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200"
          >
            Conexão instável com o servidor ({error}). Exibindo último estado sincronizado.
          </div>
        ) : null}

        {loading ? (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-32 animate-pulse rounded-2xl border border-[#2A2A32] bg-[#141417]"
              />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          /* Coach Pre-Heat TV Landing: Giant Scannable QR Code ready for athletes */
          <section className="animate-plate-enter mx-auto mt-4 grid max-w-4xl grid-cols-1 items-center gap-8 rounded-3xl border-2 border-[#2A2A32] bg-[#141417] p-6 sm:p-10 md:grid-cols-[auto_1fr]">
            <div className="mx-auto rounded-2xl border-4 border-[#F5C518] bg-white p-4">
              <QRCodeSVG
                value={athleteUrl || 'https://echobox.example'}
                size={230}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#09090B"
              />
            </div>

            <div className="text-center md:text-left">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C518]/15 px-3 py-1 text-xs font-extrabold text-[#F5C518]">
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                Aguardando largada
              </span>
              <h2 className="font-display mt-3 text-4xl leading-none font-extrabold text-white sm:text-5xl">
                Escaneie para iniciar seu Murph
              </h2>
              <p className="mt-3 text-base text-[#A1A1AA]">
                Aponte a câmera do celular para o QR Code, digite seu nome, escolha a modalidade e dê o play. Seu progresso aparece aqui na TV em tempo real.
              </p>
              <p className="mt-4 inline-block rounded-xl border border-[#2A2A32] bg-[#09090B] px-3.5 py-2 font-mono text-xs font-semibold text-[#F5C518] break-all">
                {shortUrl}
              </p>
            </div>
          </section>
        ) : (
          <div
            className={`grid grid-cols-1 gap-4 ${
              useTwoColGrid ? 'xl:grid-cols-2' : 'mx-auto max-w-5xl'
            }`}
          >
            {sessions.map((item, idx) => (
              <RankingCard
                key={item.id}
                session={item}
                rank={idx + 1}
                nowMs={nowMs}
              />
            ))}
          </div>
        )}
      </main>

      {/* Fullscreen QR Code Overlay Modal for Coach */}
      {qrModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-black/90 p-6 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-modal-title"
          onClick={() => setQrModalOpen(false)}
        >
          <div
            className="relative w-full max-w-lg rounded-3xl border-2 border-[#F5C518] bg-[#141417] p-8 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQrModalOpen(false)}
              aria-label="Fechar QR Code"
              className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-xl border border-[#2A2A32] bg-[#09090B] text-[#A1A1AA] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="flex items-center justify-center gap-3">
              <EchoLogo size="md" />
              <div className="text-left">
                <p translate="no" className="text-xs font-extrabold tracking-[0.18em] text-[#F5C518]">
                  ECHO BOX
                </p>
                <h2
                  id="qr-modal-title"
                  className="font-display text-3xl leading-none font-extrabold text-white"
                >
                  MURPH 2026
                </h2>
              </div>
            </div>

            <div className="mx-auto mt-6 inline-block rounded-2xl border-4 border-[#F5C518] bg-white p-5">
              <QRCodeSVG
                value={athleteUrl || 'https://echobox.example'}
                size={280}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#09090B"
              />
            </div>

            <p className="font-display mt-5 text-2xl font-extrabold text-white">
              Aponte a câmera e comece seu treino
            </p>
            <p className="mt-2 rounded-xl border border-[#2A2A32] bg-[#09090B] px-3 py-2 font-mono text-xs font-semibold text-[#F5C518] break-all">
              {shortUrl}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function LiveStatusPill({ status }: { status: 'connecting' | 'live' | 'reconnecting' }) {
  if (status === 'live') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400">
        <span className="relative flex h-2 w-2" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
        </span>
        AO VIVO
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
      <span className="h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
      {status === 'connecting' ? 'CONECTANDO…' : 'RECONECTANDO…'}
    </span>
  );
}

function StatBadge({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  accent: 'gold' | 'emerald' | 'neutral';
}) {
  const valueClass =
    accent === 'gold'
      ? 'text-[#F5C518]'
      : accent === 'emerald'
        ? 'text-emerald-400'
        : 'text-white';
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-[#2A2A32] bg-[#141417] px-3.5 py-2">
      {icon}
      <div className="leading-tight">
        <p className={`font-display text-2xl leading-none font-extrabold tabular-nums ${valueClass}`}>
          {value}
        </p>
        <p className="mt-0.5 text-[10px] font-semibold text-[#A1A1AA]">{label}</p>
      </div>
    </div>
  );
}

function FilterPill({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] ${
        active
          ? 'bg-[#F5C518] text-[#09090B]'
          : 'border border-[#2A2A32] bg-[#141417] text-[#D4D4D8] hover:border-[#42424F] hover:text-white'
      }`}
    >
      {label}
    </button>
  );
}

const RankingCard = memo(function RankingCard({
  session,
  rank,
  nowMs,
}: {
  session: MurphSessionRecord;
  rank: number;
  nowMs: number;
}) {
  const modeInfo = MURPH_MODES[session.mode];
  const isCompleted = session.status === 'completed';
  const liveElapsedMs = isCompleted
    ? session.elapsed_ms
    : Math.max(session.elapsed_ms, nowMs - Date.parse(session.started_at));
  const remainingReps = Math.max(0, session.total_reps - session.completed_reps);

  const rankBadgeStyle = isCompleted
    ? rank === 1
      ? 'bg-[#F5C518] text-[#09090B] border-[#F5C518]'
      : rank === 2
        ? 'bg-[#E4E4E7] text-[#09090B] border-[#E4E4E7]'
        : rank === 3
          ? 'bg-[#D97706] text-[#09090B] border-[#D97706]'
          : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
    : 'bg-[#1D1D22] text-[#F5C518] border-[#F5C518]/40';

  return (
    <article
      className={`relative overflow-hidden rounded-2xl border-2 p-5 transition-colors ${
        isCompleted && rank === 1
          ? 'border-[#F5C518]/80 bg-[#17150D]'
          : isCompleted
            ? 'border-emerald-500/40 bg-[#101813]'
            : 'border-[#2A2A32] bg-[#141417]'
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <div
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border font-display text-3xl font-extrabold tabular-nums ${rankBadgeStyle}`}
          >
            {rank}º
          </div>

          <div className="min-w-0">
            <h2 className="truncate font-display text-3xl leading-none font-extrabold tracking-tight text-white sm:text-4xl">
              {session.athlete_name}
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="rounded-md border border-[#2A2A32] bg-[#09090B] px-2.5 py-0.5 text-[#D4D4D8]">
                {modeInfo?.shortName ?? session.mode}
              </span>
              {isCompleted ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2.5 py-0.5 text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Finalizado
                </span>
              ) : (
                <span
                  translate="no"
                  className="rounded-md bg-[#F5C518]/15 px-2.5 py-0.5 text-[#F5C518]"
                >
                  {session.current_stage_label}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="shrink-0 text-right tabular-nums">
          <p
            className={`font-display text-4xl leading-none font-extrabold sm:text-5xl ${
              isCompleted ? 'text-emerald-400' : 'text-[#F5C518]'
            }`}
          >
            {formatDuration(liveElapsedMs, isCompleted)}
          </p>
          <p className="mt-1 text-xs font-bold text-[#A1A1AA]">
            {session.progress_percent}% concluído
          </p>
        </div>
      </div>

      {/* Progress Bar & Reps Readout */}
      <div className="mt-4">
        <div className="h-3.5 w-full overflow-hidden rounded-full bg-[#09090B]">
          <div
            className={`h-full rounded-full transition-[width] duration-500 ${
              isCompleted ? 'bg-emerald-400' : 'bg-[#F5C518]'
            }`}
            style={{ width: `${Math.max(2, session.progress_percent)}%` }}
          />
        </div>

        <div className="mt-2 flex items-center justify-between text-xs font-bold text-[#A1A1AA] tabular-nums">
          <span>
            {session.completed_reps} / {session.total_reps} reps feitas
            {!isCompleted && remainingReps > 0 ? ` • faltam ${remainingReps}` : ''}
          </span>
          <span>
            Etapas: {session.completed_stages}/{session.total_stages}
          </span>
        </div>
      </div>
    </article>
  );
});

export default RankingBoard;
