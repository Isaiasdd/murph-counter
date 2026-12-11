import { useEffect, useRef, useState } from 'react';
import { FastForward, Volume2, VolumeX, X } from 'lucide-react';
import { MURPH_MODES } from '../data/workouts';
import { useWakeLock } from '../hooks/useWakeLock';
import { playCountdownBeep, playStartGoBeep } from '../lib/audio';
import { triggerHaptic } from '../lib/time';
import type { MurphModeId } from '../types/murph';
import { EchoLogo } from './EchoLogo';

interface CountdownScreenProps {
  athleteName: string;
  mode: MurphModeId;
  durationSeconds?: number;
  onComplete: () => void;
  onCancel: () => void;
}

export function CountdownScreen({
  athleteName,
  mode,
  durationSeconds = 10,
  onComplete,
  onCancel,
}: CountdownScreenProps) {
  useWakeLock(true);

  const [remainingMs, setRemainingMs] = useState<number>(durationSeconds * 1000);
  const [muted, setMuted] = useState(false);
  const [goPhase, setGoPhase] = useState(false);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const completedRef = useRef(false);
  const lastBeepSecondRef = useRef<number>(durationSeconds + 1);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const modeConfig = MURPH_MODES[mode];

  useEffect(() => {
    const totalMs = durationSeconds * 1000;
    const endAt = Date.now() + totalMs;

    const interval = window.setInterval(() => {
      const left = Math.max(0, endAt - Date.now());
      setRemainingMs(left);

      const sec = Math.ceil(left / 1000);
      if (sec <= 3 && sec >= 1 && sec < lastBeepSecondRef.current) {
        lastBeepSecondRef.current = sec;
        triggerHaptic(25);
        if (!mutedRef.current) {
          playCountdownBeep();
        }
      }

      if (left === 0 && !completedRef.current) {
        completedRef.current = true;
        window.clearInterval(interval);
        setGoPhase(true);
        triggerHaptic([60, 40, 90]);
        if (!mutedRef.current) {
          playStartGoBeep();
        }
        // Brief "GO!" flash before starting the official WOD clock at 00:00.0
        window.setTimeout(() => {
          onCompleteRef.current();
        }, 420);
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [durationSeconds]);

  const displaySeconds = Math.ceil(remainingMs / 1000);
  const progress = Math.max(0, Math.min(1, remainingMs / (durationSeconds * 1000)));
  const isFinalThree = !goPhase && displaySeconds <= 3 && displaySeconds >= 1;

  // SVG Ring metrics
  const radius = 122;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progress);

  const handleSkip = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    triggerHaptic([40, 40, 60]);
    if (!mutedRef.current) {
      playStartGoBeep();
    }
    onCompleteRef.current();
  };

  return (
    <div className="scoreboard-grid flex min-h-dvh flex-col justify-between bg-[#09090B] px-4 py-6 text-[#FAFAFA]">
      {/* Top Bar: Echo Box Identity + Sound Toggle */}
      <header className="mx-auto flex w-full max-w-lg items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <EchoLogo size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">{athleteName}</p>
            <p className="truncate text-xs font-bold text-[#F5C518]">{modeConfig.name}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? 'Ativar som da contagem' : 'Silenciar contagem'}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#2A2A32] bg-[#141417] text-[#D4D4D8] transition-colors hover:border-[#F5C518]/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
        >
          {muted ? (
            <VolumeX className="h-5 w-5 text-[#A1A1AA]" aria-hidden="true" />
          ) : (
            <Volume2 className="h-5 w-5 text-[#F5C518]" aria-hidden="true" />
          )}
        </button>
      </header>

      {/* Center: Massive CrossFit 10s Countdown Ring */}
      <main className="mx-auto flex w-full max-w-lg flex-col items-center justify-center py-6 text-center">
        <p className="text-xs font-extrabold tracking-[0.22em] text-[#F5C518]">
          {goPhase ? 'VALENDO!' : 'PREPARE-SE PARA A LARGADA'}
        </p>

        <div className="relative mt-6 flex h-72 w-72 items-center justify-center sm:h-80 sm:w-80">
          <svg
            viewBox="0 0 280 280"
            className="h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="140"
              cy="140"
              r={radius}
              fill="rgba(20, 20, 23, 0.85)"
              stroke="#2A2A32"
              strokeWidth="12"
            />
            <circle
              cx="140"
              cy="140"
              r={radius}
              fill="none"
              stroke={goPhase ? '#34D399' : isFinalThree ? '#FFE042' : '#F5C518'}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={goPhase ? 0 : strokeOffset}
              className="transition-[stroke] duration-150"
            />
          </svg>

          <div
            className="absolute inset-0 flex flex-col items-center justify-center"
            aria-live="assertive"
          >
            <span
              className={`font-display leading-none font-extrabold tabular-nums transition-transform duration-150 ${
                goPhase
                  ? 'text-8xl text-emerald-400 sm:text-9xl'
                  : isFinalThree
                    ? 'scale-105 text-[9.5rem] text-[#FFE042] sm:text-[10.5rem]'
                    : 'text-[9.5rem] text-[#F5C518] sm:text-[10.5rem]'
              }`}
            >
              {goPhase ? 'GO!' : displaySeconds}
            </span>
            {!goPhase ? (
              <span className="mt-1 text-xs font-bold text-[#A1A1AA]">
                segundos
              </span>
            ) : null}
          </div>
        </div>

        <p className="mt-6 max-w-xs text-sm font-medium text-[#A1A1AA]">
          {goPhase
            ? 'Cronômetro oficial iniciado!'
            : 'O tempo oficial do Murph começa automaticamente quando a contagem zerar.'}
        </p>
      </main>

      {/* Bottom Controls: Cancel or Skip Countdown */}
      <footer className="pb-safe mx-auto grid w-full max-w-lg grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex h-14 items-center justify-center gap-2 rounded-2xl border border-[#2A2A32] bg-[#141417] px-4 text-sm font-bold text-[#D4D4D8] transition-colors hover:border-red-500/50 hover:text-red-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          <span>Cancelar</span>
        </button>

        <button
          type="button"
          onClick={handleSkip}
          className="flex h-14 items-center justify-center gap-2 rounded-2xl border border-[#F5C518]/45 bg-[#1A180F] px-4 text-sm font-extrabold text-[#F5C518] transition-colors hover:bg-[#272417] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
        >
          <FastForward className="h-4 w-4" aria-hidden="true" />
          <span>Iniciar agora</span>
        </button>
      </footer>
    </div>
  );
}
