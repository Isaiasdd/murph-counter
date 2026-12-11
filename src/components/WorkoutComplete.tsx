import { useState } from 'react';
import { CheckCircle2, Download, RotateCcw } from 'lucide-react';
import { MURPH_MODES, type WorkoutMetrics } from '../data/workouts';
import { downloadStoryBlob, generateMurphStoryBlob } from '../lib/storyCard';
import { formatClockTime, formatDuration } from '../lib/time';
import type { LocalWorkoutSession } from '../types/murph';
import { EchoLogo } from './EchoLogo';

interface WorkoutCompleteProps {
  session: LocalWorkoutSession;
  metrics: WorkoutMetrics;
  onStartNew: () => void;
}

function InstagramIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      fill="none"
    >
      <defs>
        <linearGradient id="ig-story-grad" x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FD5949" />
          <stop offset="35%" stopColor="#D6249F" />
          <stop offset="70%" stopColor="#833AB4" />
          <stop offset="100%" stopColor="#FCAF45" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="5.5" fill="url(#ig-story-grad)" />
      <rect x="6.5" y="6.5" width="11" height="11" rx="3.2" stroke="#FFFFFF" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="2.6" stroke="#FFFFFF" strokeWidth="1.8" />
      <circle cx="15.8" cy="8.2" r="0.95" fill="#FFFFFF" />
    </svg>
  );
}

export function WorkoutComplete({
  session,
  metrics,
  onStartNew,
}: WorkoutCompleteProps) {
  const [busyAction, setBusyAction] = useState<'story' | 'download' | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const modeConfig = MURPH_MODES[session.mode];

  const handleShareInstagramStory = async () => {
    setBusyAction('story');
    setFeedback(null);
    try {
      const blob = await generateMurphStoryBlob(session, metrics);
      const file = new File([blob], 'echo-box-murph-2026-story.png', {
        type: 'image/png',
      });

      const shareData: ShareData = {
        files: [file],
        title: 'Echo Box — Murph 2026',
        text: `Murph 2026 concluído no Echo Box em ${formatDuration(session.elapsedMs, true)}!`,
      };

      if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
        await navigator.share(shareData);
        setFeedback('Pronto! Selecione Instagram Stories para publicar.');
      } else {
        downloadStoryBlob(blob, session.athleteName);
        setFeedback('Card 9:16 salvo! Abra o Instagram e publique nos seus Stories.');
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setFeedback(null);
      } else {
        setFeedback('Não foi possível abrir o compartilhamento. Tente baixar o card abaixo.');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadCard = async () => {
    setBusyAction('download');
    setFeedback(null);
    try {
      const blob = await generateMurphStoryBlob(session, metrics);
      downloadStoryBlob(blob, session.athleteName);
      setFeedback('Imagem 9:16 salva na galeria! Pronta para postar nos Stories.');
    } catch {
      setFeedback('Não foi possível gerar a imagem agora. Tente novamente.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="scoreboard-grid flex min-h-dvh flex-col items-center justify-center bg-[#09090B] px-4 py-8 text-[#FAFAFA]">
      <main className="animate-plate-enter w-full max-w-md rounded-3xl border-2 border-[#F5C518] bg-[#141417] p-6 text-center">
        <div className="mx-auto flex justify-center">
          <EchoLogo size="lg" />
        </div>

        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-400">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>Tempo registrado no Echo Box</span>
        </div>

        <h1 className="font-display mt-3 text-4xl font-extrabold tracking-tight text-white">
          MURPH CONCLUÍDO!
        </h1>
        <p className="mt-1 text-lg font-bold text-[#F5C518]">{session.athleteName}</p>
        <p className="text-sm font-medium text-[#A1A1AA]">{modeConfig.name}</p>

        {/* Official Time Box */}
        <div className="mt-6 rounded-2xl border border-[#2A2A32] bg-[#09090B] px-4 py-5">
          <p className="text-xs font-semibold text-[#A1A1AA]">Tempo oficial do WOD</p>
          <p className="font-display mt-1 text-6xl leading-none font-extrabold tracking-tight text-[#F5C518] tabular-nums sm:text-7xl">
            {formatDuration(session.elapsedMs, true)}
          </p>
          <p className="mt-2 text-xs text-[#71717A] tabular-nums">
            Início {formatClockTime(session.startedAt)}
            {session.finishedAt ? ` • Fim ${formatClockTime(session.finishedAt)}` : ''}
          </p>
        </div>

        {/* Summary Metrics */}
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-[#2A2A32] bg-[#09090B] p-3">
            <p className="font-display text-2xl font-extrabold text-white tabular-nums">
              {metrics.completedReps}
            </p>
            <p className="text-[11px] font-medium text-[#A1A1AA]">Repetições</p>
          </div>
          <div className="rounded-xl border border-[#2A2A32] bg-[#09090B] p-3">
            <p className="font-display text-2xl font-extrabold text-white tabular-nums">
              {modeConfig.runDistance}
            </p>
            <p className="text-[11px] font-medium text-[#A1A1AA]">2× Corrida</p>
          </div>
          <div className="rounded-xl border border-[#2A2A32] bg-[#09090B] p-3">
            <p className="font-display text-2xl font-extrabold text-emerald-400 tabular-nums">
              {metrics.progressPercent}%
            </p>
            <p className="text-[11px] font-medium text-[#A1A1AA]">Concluído</p>
          </div>
        </div>

        {/* Share Area (Instagram Stories + 9:16 Card Download) */}
        <section
          aria-labelledby="share-section-title"
          className="mt-6 rounded-2xl border border-[#2A2A32] bg-[#09090B] p-4 text-left"
        >
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2
              id="share-section-title"
              className="font-display text-xl font-extrabold tracking-wide text-white"
            >
              Compartilhar
            </h2>
            <span className="text-[11px] font-semibold text-[#A1A1AA]">
              Card 9:16 para Story
            </span>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleShareInstagramStory()}
              className="flex h-14 w-full items-center justify-center gap-2.5 whitespace-nowrap rounded-xl bg-[#F5C518] px-4 font-display text-xl font-extrabold tracking-wide text-[#09090B] transition-[background-color,transform] duration-150 hover:bg-[#FFE042] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE042] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] disabled:opacity-60 sm:text-2xl"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#09090B]/90 p-1">
                <InstagramIcon className="h-6 w-6" />
              </span>
              <span>
                {busyAction === 'story' ? 'GERANDO STORY…' : 'POSTAR NO STORY'}
              </span>
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleDownloadCard()}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#2A2A32] bg-[#141417] px-4 text-xs font-bold text-[#D4D4D8] transition-colors hover:border-[#F5C518]/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] disabled:opacity-60"
            >
              <Download className="h-4 w-4 text-[#F5C518]" aria-hidden="true" />
              <span>
                {busyAction === 'download' ? 'Gerando imagem…' : 'Baixar imagem 9:16 na galeria'}
              </span>
            </button>
          </div>

          <div aria-live="polite" className="min-h-0">
            {feedback ? (
              <p className="mt-2.5 text-center text-xs font-semibold text-[#F5C518]">
                {feedback}
              </p>
            ) : null}
          </div>
        </section>

        {/* Start New Workout */}
        <button
          type="button"
          onClick={onStartNew}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#2A2A32] bg-[#1D1D22] text-sm font-bold text-white transition-colors hover:bg-[#27272E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Iniciar novo treino</span>
        </button>
      </main>
    </div>
  );
}
