import { memo, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Flag,
  RotateCcw,
  Undo2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { MURPH_MODES, type WorkoutMetrics } from '../data/workouts';
import { useWakeLock } from '../hooks/useWakeLock';
import type { SyncState } from '../hooks/useWorkoutSession';
import type { LocalWorkoutSession, StageDefinition, StageProgress } from '../types/murph';
import { EchoLogo } from './EchoLogo';
import { ExerciseIcon } from './ExerciseIcon';
import { LiveClock } from './LiveClock';

interface WorkoutTrackerProps {
  session: LocalWorkoutSession;
  metrics: WorkoutMetrics;
  syncState: SyncState;
  undoStacks: Record<string, number[]>;
  onAddReps: (stageId: string, delta: number) => void;
  onUndoStage: (stageId: string) => void;
  onToggleStage: (stageId: string) => void;
  onCompleteRound: (roundNumber: number) => void;
  onFinishWorkout: (markAllRemainingComplete: boolean) => void;
  onAbandonWorkout: () => Promise<void>;
}

export function WorkoutTracker({
  session,
  metrics,
  syncState,
  undoStacks,
  onAddReps,
  onUndoStage,
  onToggleStage,
  onCompleteRound,
  onFinishWorkout,
  onAbandonWorkout,
}: WorkoutTrackerProps) {
  useWakeLock(true);

  const modeConfig = MURPH_MODES[session.mode];
  const [selectedRound, setSelectedRound] = useState<number>(1);
  const [modal, setModal] = useState<'none' | 'abandon' | 'finish_early'>('none');

  const stageProgressMap = useMemo(() => {
    const map = new Map<string, StageProgress>();
    for (const s of session.stagesState) {
      map.set(s.id, s);
    }
    return map;
  }, [session.stagesState]);

  const run1Stage = modeConfig.stages[0];
  const run2Stage = modeConfig.stages[modeConfig.stages.length - 1];
  const exerciseStages = useMemo(
    () => modeConfig.stages.filter((s) => s.type === 'exercise'),
    [modeConfig.stages],
  );

  // Per-round summaries for 5 Rounds & 10 Rounds modes
  const roundSummaries = useMemo(() => {
    if (!modeConfig.roundsCount) return [];
    const list: Array<{
      round: number;
      stages: StageDefinition[];
      done: boolean;
      repsDone: number;
      repsTarget: number;
    }> = [];

    for (let r = 1; r <= modeConfig.roundsCount; r++) {
      const stages = exerciseStages.filter((s) => s.round === r);
      let repsDone = 0;
      let repsTarget = 0;
      let done = true;
      for (const s of stages) {
        const st = stageProgressMap.get(s.id);
        repsTarget += s.target;
        repsDone += st?.completed ? s.target : st?.completedReps ?? 0;
        if (!st?.completed) done = false;
      }
      list.push({ round: r, stages, done, repsDone, repsTarget });
    }
    return list;
  }, [exerciseStages, modeConfig.roundsCount, stageProgressMap]);

  // Smoothly auto-advance to next incomplete round once selected round hits 100%
  useEffect(() => {
    if (!modeConfig.roundsCount) return;
    const current = roundSummaries.find((r) => r.round === selectedRound);
    if (current?.done) {
      const nextIncomplete = roundSummaries.find((r) => !r.done);
      if (nextIncomplete && nextIncomplete.round !== selectedRound) {
        setSelectedRound(nextIncomplete.round);
      }
    }
  }, [modeConfig.roundsCount, roundSummaries, selectedRound]);

  const activeRoundData = useMemo(() => {
    if (!modeConfig.roundsCount) return null;
    return roundSummaries.find((r) => r.round === selectedRound) ?? roundSummaries[0] ?? null;
  }, [modeConfig.roundsCount, roundSummaries, selectedRound]);

  const exercisesAllDone = useMemo(
    () => exerciseStages.every((s) => stageProgressMap.get(s.id)?.completed),
    [exerciseStages, stageProgressMap],
  );
  const run1Done = Boolean(stageProgressMap.get(run1Stage.id)?.completed);
  const readyForOfficialFinish = run1Done && exercisesAllDone;

  const handleFinishButtonClick = () => {
    if (readyForOfficialFinish) {
      onFinishWorkout(true);
    } else {
      setModal('finish_early');
    }
  };

  const completedRoundsCount = useMemo(
    () => roundSummaries.filter((r) => r.done).length,
    [roundSummaries],
  );

  return (
    <div className="min-h-dvh bg-[#09090B] text-[#FAFAFA] pb-28">
      <a
        href="#main-workout"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#F5C518] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#09090B]"
      >
        Pular para o treino
      </a>

      {/* Sticky Scoreboard Header — isolated LiveClock prevents parent re-renders */}
      <header className="sticky top-0 z-30 border-b border-[#2A2A32] bg-[#09090B]/95 backdrop-blur-md">
        <div className="mx-auto max-w-lg px-4 pt-3 pb-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <EchoLogo size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">
                  {session.athleteName}
                </p>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-[#F5C518]">{modeConfig.shortName}</span>
                  <span className="inline-flex items-center gap-1" aria-live="polite">
                    {syncState === 'offline' ? (
                      <>
                        <WifiOff className="h-3 w-3 text-red-400" aria-hidden="true" />
                        <span className="text-red-400">Salvo local</span>
                      </>
                    ) : (
                      <>
                        <Wifi className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                        <span className="text-emerald-400">
                          {syncState === 'syncing' ? 'Salvando…' : 'Sincronizado'}
                        </span>
                      </>
                    )}
                  </span>
                </div>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <LiveClock
                startedAt={session.startedAt}
                running
                includeTenths
                className="font-display text-4xl leading-none font-extrabold tracking-tight text-[#F5C518] sm:text-5xl"
              />
            </div>
          </div>

          {/* Overall Progress Strip */}
          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between text-xs font-semibold tabular-nums">
              <span className="text-[#A1A1AA]">
                Progresso geral • {metrics.completedReps}/{metrics.totalReps} reps
                {metrics.remainingReps > 0 ? ` (faltam ${metrics.remainingReps})` : ''}
              </span>
              <span className="font-extrabold text-white">{metrics.progressPercent}%</span>
            </div>
            <div
              className="h-2.5 w-full overflow-hidden rounded-full bg-[#1D1D22]"
              role="progressbar"
              aria-valuenow={metrics.progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progresso total do treino Murph"
            >
              <div
                className="h-full rounded-full bg-[#F5C518] transition-[width] duration-300"
                style={{ width: `${metrics.progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Interactive Stations Stack */}
      <main id="main-workout" className="mx-auto max-w-lg space-y-3.5 px-4 pt-4">
        {/* 1. Initial Run Card */}
        <RunStationCard
          stage={run1Stage}
          completed={run1Done}
          subtitle="Etapa inicial • toque para marcar concluída"
          onToggle={onToggleStage}
        />

        {/* 2. Strength Exercises: Rounds Navigator OR Direct 3-Card Stack */}
        {modeConfig.roundsCount && activeRoundData ? (
          <section aria-label="Controle de rounds" className="space-y-3">
            {/* Round Selector Plate */}
            <div className="rounded-2xl border border-[#2A2A32] bg-[#141417] p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl leading-none font-extrabold text-white">
                    Round {activeRoundData.round} de {modeConfig.roundsCount}
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-[#A1A1AA] tabular-nums">
                    {completedRoundsCount} de {modeConfig.roundsCount} rounds concluídos
                  </p>
                </div>

                {!activeRoundData.done ? (
                  <button
                    type="button"
                    onClick={() => onCompleteRound(activeRoundData.round)}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#F5C518]/45 bg-[#1D1D22] px-3 text-xs font-extrabold text-[#F5C518] transition-colors hover:bg-[#272417] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                    <span>Fechar R{activeRoundData.round}</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-400">
                    <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                    Round concluído
                  </span>
                )}
              </div>

              <div className="grid grid-cols-5 gap-2" role="tablist" aria-label="Selecionar round">
                {roundSummaries.map((r) => {
                  const isCurrent = r.round === activeRoundData.round;
                  return (
                    <button
                      key={r.round}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      onClick={() => setSelectedRound(r.round)}
                      className={`flex h-11 items-center justify-center gap-1 rounded-xl border text-sm font-extrabold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] ${
                        r.done
                          ? isCurrent
                            ? 'border-[#F5C518] bg-emerald-500/20 text-emerald-300'
                            : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400'
                          : isCurrent
                            ? 'border-[#F5C518] bg-[#F5C518] text-[#09090B]'
                            : 'border-[#2A2A32] bg-[#09090B] text-[#A1A1AA] hover:border-[#3F3F4A] hover:text-white'
                      }`}
                    >
                      {r.done ? <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" /> : null}
                      <span>R{r.round}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Round's 3 Direct Exercise Counter Cards */}
            <div className="space-y-3">
              {activeRoundData.stages.map((stage) => {
                const progress = stageProgressMap.get(stage.id);
                return (
                  <ExerciseStationCard
                    key={stage.id}
                    stage={stage}
                    completedReps={progress?.completedReps ?? 0}
                    completed={Boolean(progress?.completed)}
                    canUndo={(undoStacks[stage.id]?.length ?? 0) > 0}
                    onAddReps={onAddReps}
                    onUndo={onUndoStage}
                    onToggleComplete={onToggleStage}
                  />
                );
              })}
            </div>
          </section>
        ) : (
          /* Direct 3 Exercise Counter Cards for Murph Completo & Meio Murph */
          <section aria-label="Exercícios do Murph" className="space-y-3">
            {exerciseStages.map((stage) => {
              const progress = stageProgressMap.get(stage.id);
              return (
                <ExerciseStationCard
                  key={stage.id}
                  stage={stage}
                  completedReps={progress?.completedReps ?? 0}
                  completed={Boolean(progress?.completed)}
                  canUndo={(undoStacks[stage.id]?.length ?? 0) > 0}
                  onAddReps={onAddReps}
                  onUndo={onUndoStage}
                  onToggleComplete={onToggleStage}
                />
              );
            })}
          </section>
        )}

        {/* 3. Final Run Card */}
        <RunStationCard
          stage={run2Stage}
          completed={Boolean(stageProgressMap.get(run2Stage.id)?.completed)}
          subtitle={
            readyForOfficialFinish
              ? 'Última etapa! Toque ao cruzar a linha para travar seu tempo.'
              : 'Etapa final • toque ao concluir a última corrida'
          }
          highlight={readyForOfficialFinish}
          onToggle={onToggleStage}
        />
      </main>

      {/* Sticky Bottom Action Bar (MurphChallenge-inspired thumb reach) */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-[#2A2A32] bg-[#09090B]/95 px-4 pt-3 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-lg items-center gap-2.5">
          <button
            type="button"
            onClick={() => setModal('abandon')}
            className="inline-flex h-13 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#2A2A32] bg-[#141417] px-4 text-sm font-bold text-[#D4D4D8] transition-colors hover:border-red-500/50 hover:text-red-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reiniciar</span>
          </button>

          <button
            type="button"
            onClick={handleFinishButtonClick}
            className={`flex h-13 flex-1 items-center justify-center gap-2 rounded-xl px-4 font-display text-xl font-extrabold tracking-wide transition-[background-color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] ${
              readyForOfficialFinish
                ? 'bg-[#F5C518] text-[#09090B] hover:bg-[#FFE042]'
                : 'border border-[#F5C518]/45 bg-[#1A180F] text-[#F5C518] hover:bg-[#272417]'
            }`}
          >
            <Flag className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">FINALIZAR MURPH</span>
          </button>
        </div>
      </div>

      {/* Confirmation Modal: Abandon / Reset */}
      {modal === 'abandon' ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="abandon-dialog-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#2A2A32] bg-[#141417] p-5">
            <h3
              id="abandon-dialog-title"
              className="font-display text-2xl font-extrabold text-white"
            >
              Reiniciar este Murph?
            </h3>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              O cronômetro atual e as repetições marcadas serão cancelados e removidos do painel do evento.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setModal('none')}
                className="h-12 rounded-xl border border-[#2A2A32] bg-[#1D1D22] text-sm font-bold text-white transition-colors hover:bg-[#27272E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
              >
                Continuar WOD
              </button>
              <button
                type="button"
                onClick={() => {
                  setModal('none');
                  void onAbandonWorkout();
                }}
                className="h-12 rounded-xl bg-red-600 text-sm font-bold text-white transition-colors hover:bg-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              >
                Sim, reiniciar
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Confirmation Modal: Finish Before 100% */}
      {modal === 'finish_early' ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="finish-early-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#2A2A32] bg-[#141417] p-5">
            <h3
              id="finish-early-title"
              className="font-display text-2xl font-extrabold text-white"
            >
              Finalizar treino agora?
            </h3>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Você está com <strong className="text-white">{metrics.progressPercent}%</strong> marcado ({metrics.completedReps}/{metrics.totalReps} reps). Se já concluiu tudo na prática e esqueceu de marcar alguma etapa, marque tudo abaixo.
            </p>
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setModal('none');
                  onFinishWorkout(true);
                }}
                className="h-12 w-full rounded-xl bg-[#F5C518] font-display text-xl font-extrabold text-[#09090B] transition-colors hover:bg-[#FFE042] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE042]"
              >
                CONCLUIR 100% E TRAVAR TEMPO
              </button>
              <button
                type="button"
                onClick={() => setModal('none')}
                className="h-12 w-full rounded-xl border border-[#2A2A32] bg-[#1D1D22] text-sm font-bold text-white transition-colors hover:bg-[#27272E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
              >
                Voltar e continuar marcando
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

interface RunStationCardProps {
  stage: StageDefinition;
  completed: boolean;
  subtitle: string;
  highlight?: boolean;
  onToggle: (stageId: string) => void;
}

const RunStationCard = memo(function RunStationCard({
  stage,
  completed,
  subtitle,
  highlight = false,
  onToggle,
}: RunStationCardProps) {
  return (
    <button
      type="button"
      onClick={() => onToggle(stage.id)}
      className={`flex w-full items-center justify-between gap-3 rounded-2xl border-2 p-4 text-left transition-[border-color,background-color,transform] duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] ${
        completed
          ? 'border-emerald-500/45 bg-[#101A14]'
          : highlight
            ? 'border-[#F5C518] bg-[#1D1A0E]'
            : 'border-[#2A2A32] bg-[#141417] hover:border-[#F5C518]/50'
      }`}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-colors ${
            completed
              ? 'bg-emerald-400 text-[#09090B]'
              : highlight
                ? 'bg-[#F5C518] text-[#09090B]'
                : 'bg-[#1D1D22] text-[#F5C518]'
          }`}
        >
          <ExerciseIcon type="run" className="h-6 w-6" />
        </div>

        <div className="min-w-0">
          <h3
            className={`font-display text-2xl leading-tight font-extrabold ${
              completed ? 'text-emerald-300 line-through decoration-emerald-400/70' : 'text-white'
            }`}
          >
            {stage.label}
          </h3>
          <p className={`mt-0.5 text-xs font-semibold ${completed ? 'text-emerald-400' : 'text-[#A1A1AA]'}`}>
            {completed ? 'Concluída! (toque para desmarcar)' : subtitle}
          </p>
        </div>
      </div>

      <span
        aria-hidden="true"
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 transition-colors ${
          completed
            ? 'border-emerald-400 bg-emerald-400 text-[#09090B]'
            : highlight
              ? 'border-[#F5C518] bg-[#F5C518] text-[#09090B]'
              : 'border-[#3F3F4A] bg-[#09090B] text-transparent'
        }`}
      >
        <Check className="h-6 w-6 stroke-[3]" />
      </span>
    </button>
  );
});

interface ExerciseStationCardProps {
  stage: StageDefinition;
  completedReps: number;
  completed: boolean;
  canUndo: boolean;
  onAddReps: (stageId: string, delta: number) => void;
  onUndo: (stageId: string) => void;
  onToggleComplete: (stageId: string) => void;
}

const ExerciseStationCard = memo(function ExerciseStationCard({
  stage,
  completedReps,
  completed,
  canUndo,
  onAddReps,
  onUndo,
  onToggleComplete,
}: ExerciseStationCardProps) {
  const safeDone = completed ? stage.target : Math.min(stage.target, completedReps);
  const remaining = Math.max(0, stage.target - safeDone);
  const pct = stage.target > 0 ? Math.min(100, Math.round((safeDone / stage.target) * 100)) : 0;

  // Smart batch increments tailored to the stage target (zero wasted buttons on 10-rep sets)
  const increments = stage.target <= 20 ? [1, 5, 10] : [1, 5, 10, 20];
  const movementName =
    stage.exercise === 'pullups'
      ? 'Pull-ups'
      : stage.exercise === 'pushups'
        ? 'Push-ups'
        : 'Air Squats';

  return (
    <article
      className={`rounded-2xl border-2 p-4 transition-colors ${
        completed
          ? 'border-emerald-500/40 bg-[#101A14]'
          : safeDone > 0
            ? 'border-[#F5C518]/55 bg-[#141417]'
            : 'border-[#2A2A32] bg-[#141417]'
      }`}
    >
      {/* Top Row: Movement + Remaining vs Done/Target */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              completed
                ? 'bg-emerald-400 text-[#09090B]'
                : 'bg-[#1D1D22] text-[#F5C518]'
            }`}
          >
            <ExerciseIcon
              type="exercise"
              exercise={stage.exercise}
              className="h-6 w-6"
            />
          </div>

          <div className="min-w-0">
            <h3
              translate="no"
              className={`font-display text-2xl leading-none font-extrabold ${
                completed ? 'text-emerald-300' : 'text-white'
              }`}
            >
              {movementName}
            </h3>
            <p
              className={`mt-1 text-xs font-bold tabular-nums ${
                completed ? 'text-emerald-400' : 'text-[#A1A1AA]'
              }`}
            >
              {completed ? 'Concluído!' : `Faltam ${remaining} reps`}
            </p>
          </div>
        </div>

        <div className="shrink-0 text-right tabular-nums">
          <p
            className={`font-display text-3xl leading-none font-extrabold ${
              completed ? 'text-emerald-400' : 'text-[#F5C518]'
            }`}
          >
            {safeDone}
            <span className="text-lg font-bold text-[#71717A]"> / {stage.target}</span>
          </p>
        </div>
      </div>

      {/* Stage Progress Bar */}
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#09090B]">
        <div
          className={`h-full rounded-full transition-[width] duration-200 ${
            completed ? 'bg-emerald-400' : 'bg-[#F5C518]'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Tactile Controls: Increments + Undo + Check Complete */}
      <div className="mt-3.5 flex items-center gap-2">
        <div
          className={`grid flex-1 gap-2 ${
            increments.length === 3 ? 'grid-cols-3' : 'grid-cols-4'
          }`}
        >
          {increments.map((step) => (
            <button
              key={step}
              type="button"
              disabled={completed}
              onClick={() => onAddReps(stage.id, step)}
              aria-label={`Adicionar ${step} ${movementName}`}
              className="flex h-13 items-center justify-center rounded-xl border border-[#F5C518]/35 bg-[#1D1D22] font-display text-2xl font-extrabold text-[#F5C518] tabular-nums transition-[background-color,border-color,transform] duration-100 hover:border-[#F5C518] hover:bg-[#272417] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] disabled:opacity-30"
            >
              +{step}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={!canUndo}
          onClick={() => onUndo(stage.id)}
          aria-label={`Desfazer última marcação de ${movementName}`}
          title="Desfazer"
          className="flex h-13 w-12 shrink-0 items-center justify-center rounded-xl border border-[#2A2A32] bg-[#09090B] text-[#D4D4D8] transition-[color,border-color,transform] duration-100 hover:border-[#F5C518]/50 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] disabled:opacity-25"
        >
          <Undo2 className="h-5 w-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onToggleComplete(stage.id)}
          aria-label={
            completed
              ? `Desmarcar ${movementName}`
              : `Concluir todos os ${stage.target} ${movementName}`
          }
          title={completed ? 'Desmarcar' : 'Concluir etapa'}
          className={`flex h-13 w-12 shrink-0 items-center justify-center rounded-xl border-2 transition-[background-color,border-color,transform] duration-100 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] ${
            completed
              ? 'border-emerald-400 bg-emerald-400 text-[#09090B]'
              : 'border-[#F5C518] bg-[#F5C518] text-[#09090B] hover:bg-[#FFE042]'
          }`}
        >
          <Check className="h-6 w-6 stroke-[3]" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
});
