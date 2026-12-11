import { lazy, Suspense, useEffect, useState } from 'react';
import { SetupScreen } from './components/SetupScreen';
import { WorkoutComplete } from './components/WorkoutComplete';
import { WorkoutTracker } from './components/WorkoutTracker';
import { useWorkoutSession } from './hooks/useWorkoutSession';

const RankingBoard = lazy(() => import('./components/RankingBoard'));

type AppRoute = 'workout' | 'ranking';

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

  if (!session || !metrics) {
    return <SetupScreen onStart={startWorkout} />;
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
