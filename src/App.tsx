import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { CountdownScreen } from './components/CountdownScreen';
import { SetupScreen } from './components/SetupScreen';
import { WorkoutComplete } from './components/WorkoutComplete';
import { WorkoutTracker } from './components/WorkoutTracker';
import { useWorkoutSession } from './hooks/useWorkoutSession';
import { unlockTimerAudio } from './lib/audio';
import { saveLastAthleteName } from './lib/storage';
import type { MurphModeId } from './types/murph';

const RankingBoard = lazy(() => import('./components/RankingBoard'));

type AppRoute = 'workout' | 'ranking';

interface PendingStart {
  athleteName: string;
  mode: MurphModeId;
}

function parseRouteFromLocation(): AppRoute {
  if (typeof window === 'undefined') return 'workout';
  const hash = window.location.hash.toLowerCase();
  const pathname = window.location.pathname.toLowerCase();
  if (
    hash.startsWith('#/ranking') ||
    hash === '#ranking' ||
    /\/ranking\/?$/.test(pathname)
  ) {
    return 'ranking';
  }
  return 'workout';
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [pendingStart, setPendingStart] = useState<PendingStart | null>(null);
  const pendingStartRef = useRef<PendingStart | null>(null);
  pendingStartRef.current = pendingStart;

  const {
    session,
    metrics,
    syncState,
    undoStacks,
    startWorkout,
    addReps,
    undoStage,
    toggleStageComplete,
    completeRound,
    finishWorkout,
    abandonWorkout,
    startNewAfterFinish,
  } = useWorkoutSession();

  useEffect(() => {
    const syncRoute = () => setRoute(parseRouteFromLocation());
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  const handleRequestStart = useCallback(async (athleteName: string, mode: MurphModeId) => {
    unlockTimerAudio();
    saveLastAthleteName(athleteName);
    setPendingStart({ athleteName: athleteName.trim(), mode });
  }, []);

  const handleCountdownComplete = useCallback(() => {
    const target = pendingStartRef.current;
    if (!target) return;
    pendingStartRef.current = null;
    setPendingStart(null);
    void startWorkout(target.athleteName, target.mode);
  }, [startWorkout]);

  const handleCountdownCancel = useCallback(() => {
    setPendingStart(null);
  }, []);

  if (route === 'ranking') {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-dvh items-center justify-center bg-[#09090B] font-display text-2xl font-extrabold text-[#F5C518]">
            Carregando Ranking…
          </div>
        }
      >
        <RankingBoard />
      </Suspense>
    );
  }

  if (pendingStart) {
    return (
      <CountdownScreen
        athleteName={pendingStart.athleteName}
        mode={pendingStart.mode}
        durationSeconds={10}
        onComplete={handleCountdownComplete}
        onCancel={handleCountdownCancel}
      />
    );
  }

  if (!session || !metrics) {
    return <SetupScreen onStart={handleRequestStart} />;
  }

  if (session.status === 'completed') {
    return (
      <WorkoutComplete
        session={session}
        metrics={metrics}
        onStartNew={startNewAfterFinish}
      />
    );
  }

  return (
    <WorkoutTracker
      session={session}
      metrics={metrics}
      syncState={syncState}
      undoStacks={undoStacks}
      onAddReps={addReps}
      onUndoStage={undoStage}
      onToggleStage={toggleStageComplete}
      onCompleteRound={completeRound}
      onFinishWorkout={finishWorkout}
      onAbandonWorkout={abandonWorkout}
    />
  );
}

export default App;
