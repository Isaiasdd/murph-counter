import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeWorkoutMetrics,
  createInitialStagesState,
  MURPH_MODES,
} from '../data/workouts';
import {
  loadActiveSession,
  saveActiveSession,
  saveLastAthleteName,
} from '../lib/storage';
import { createRemoteSession, syncRemoteSession } from '../lib/supabase';
import { triggerHaptic } from '../lib/time';
import type { LocalWorkoutSession, MurphModeId, StageProgress } from '../types/murph';

export type SyncState = 'idle' | 'syncing' | 'synced' | 'offline';

function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function useWorkoutSession() {
  const [session, setSession] = useState<LocalWorkoutSession | null>(() => loadActiveSession());
  const [syncState, setSyncState] = useState<SyncState>('idle');
  const [undoStacks, setUndoStacks] = useState<Record<string, number[]>>({});

  const syncTimerRef = useRef<number | null>(null);
  const latestSessionRef = useRef<LocalWorkoutSession | null>(session);
  const undoStacksRef = useRef<Record<string, number[]>>(undoStacks);
  latestSessionRef.current = session;
  undoStacksRef.current = undoStacks;

  // Warn before accidentally closing browser tab during an active WOD
  useEffect(() => {
    if (!session || session.status !== 'in_progress') return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [session?.status]);

  const flushSync = useCallback(async (target: LocalWorkoutSession) => {
    setSyncState('syncing');
    const result = await syncRemoteSession(target);
    if (result.ok) {
      setSyncState('synced');
      setSession((prev) => {
        if (!prev || prev.id !== target.id || prev.syncedToRemote) return prev;
        const updated = { ...prev, syncedToRemote: true };
        saveActiveSession(updated);
        return updated;
      });
    } else {
      setSyncState('offline');
    }
  }, []);

  const scheduleSync = useCallback(
    (target: LocalWorkoutSession, immediate = false) => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      if (immediate) {
        void flushSync(target);
      } else {
        setSyncState('syncing');
        syncTimerRef.current = window.setTimeout(() => {
          syncTimerRef.current = null;
          if (latestSessionRef.current && latestSessionRef.current.id === target.id) {
            void flushSync(latestSessionRef.current);
          }
        }, 420);
      }
    },
    [flushSync],
  );

  useEffect(() => {
    const handleOnline = () => {
      const current = latestSessionRef.current;
      if (current && current.status !== 'abandoned') {
        void flushSync(current);
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [flushSync]);

  useEffect(() => {
    return () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, []);

  const startWorkout = useCallback(async (athleteName: string, mode: MurphModeId) => {
    const cleanName = athleteName.trim();
    if (!cleanName) return;

    saveLastAthleteName(cleanName);
    const nowIso = new Date().toISOString();
    const newSession: LocalWorkoutSession = {
      id: generateSessionId(),
      athleteName: cleanName,
      mode,
      status: 'in_progress',
      startedAt: nowIso,
      finishedAt: null,
      elapsedMs: 0,
      stagesState: createInitialStagesState(mode),
      syncedToRemote: false,
    };

    triggerHaptic([20, 40, 20]);
    setUndoStacks({});
    setSession(newSession);
    saveActiveSession(newSession);

    setSyncState('syncing');
    const created = await createRemoteSession(newSession);
    if (created.ok) {
      setSyncState('synced');
      setSession((prev) => {
        if (!prev || prev.id !== newSession.id) return prev;
        const synced = { ...prev, syncedToRemote: true };
        saveActiveSession(synced);
        return synced;
      });
    } else {
      setSyncState('offline');
    }
  }, []);

  const applyStagesMutation = useCallback(
    (
      updater: (stages: StageProgress[], mode: MurphModeId) => StageProgress[],
      options?: { immediateSync?: boolean; autoFinishIfAllDone?: boolean; forceFinish?: boolean },
    ) => {
      setSession((prev) => {
        if (!prev || prev.status !== 'in_progress') return prev;
        const nextStages = updater(prev.stagesState, prev.mode);
        const metrics = computeWorkoutMetrics(prev.mode, nextStages);
        const elapsedMs = Math.max(0, Date.now() - Date.parse(prev.startedAt));

        const shouldFinish = Boolean(
          options?.forceFinish || (options?.autoFinishIfAllDone && metrics.allDone),
        );
        const updated: LocalWorkoutSession = {
          ...prev,
          stagesState: nextStages,
          elapsedMs,
          status: shouldFinish ? 'completed' : 'in_progress',
          finishedAt: shouldFinish ? new Date().toISOString() : null,
        };

        saveActiveSession(updated);
        scheduleSync(updated, Boolean(options?.immediateSync || shouldFinish));
        if (shouldFinish) {
          triggerHaptic([40, 60, 40, 60, 90]);
        }
        return updated;
      });
    },
    [scheduleSync],
  );

  const addReps = useCallback(
    (stageId: string, delta: number) => {
      const current = latestSessionRef.current;
      if (!current || current.status !== 'in_progress') return;
      const def = MURPH_MODES[current.mode].stages.find((s) => s.id === stageId);
      if (!def || def.type !== 'exercise') return;
      const prevStage = current.stagesState.find((s) => s.id === stageId);
      const prevReps = prevStage?.completedReps ?? 0;
      const nextReps = Math.max(0, Math.min(def.target, prevReps + delta));
      if (nextReps === prevReps) return;

      setUndoStacks((stacks) => ({
        ...stacks,
        [stageId]: [...(stacks[stageId] ?? []).slice(-19), prevReps],
      }));

      triggerHaptic(nextReps >= def.target ? [20, 40, 30] : 12);

      applyStagesMutation(
        (stages) =>
          stages.map((st) => {
            if (st.id !== stageId) return st;
            const nowCompleted = nextReps >= def.target;
            return {
              ...st,
              completedReps: nextReps,
              completed: nowCompleted,
              completedAt: nowCompleted ? st.completedAt ?? new Date().toISOString() : undefined,
            };
          }),
        { immediateSync: nextReps >= def.target, autoFinishIfAllDone: true },
      );
    },
    [applyStagesMutation],
  );

  const undoStage = useCallback(
    (stageId: string) => {
      const stack = undoStacksRef.current[stageId];
      if (!stack || stack.length === 0) return;

      const previousReps = stack[stack.length - 1];
      setUndoStacks((stacks) => ({
        ...stacks,
        [stageId]: (stacks[stageId] ?? []).slice(0, -1),
      }));

      triggerHaptic(10);
      applyStagesMutation(
        (stages, mode) => {
          const def = MURPH_MODES[mode].stages.find((s) => s.id === stageId);
          if (!def) return stages;
          return stages.map((st) => {
            if (st.id !== stageId) return st;
            const nowCompleted = previousReps >= def.target;
            return {
              ...st,
              completedReps: previousReps,
              completed: nowCompleted,
              completedAt: nowCompleted ? st.completedAt : undefined,
            };
          });
        },
        { immediateSync: false, autoFinishIfAllDone: false },
      );
    },
    [applyStagesMutation],
  );

  const toggleStageComplete = useCallback(
    (stageId: string) => {
      const current = latestSessionRef.current;
      if (!current || current.status !== 'in_progress') return;
      const def = MURPH_MODES[current.mode].stages.find((s) => s.id === stageId);
      if (!def) return;
      const prevStage = current.stagesState.find((s) => s.id === stageId);
      const prevReps = prevStage?.completedReps ?? 0;

      if (def.type === 'exercise') {
        setUndoStacks((stacks) => ({
          ...stacks,
          [stageId]: [...(stacks[stageId] ?? []).slice(-19), prevReps],
        }));
      }

      triggerHaptic(22);
      applyStagesMutation(
        (stages) =>
          stages.map((st) => {
            if (st.id !== stageId) return st;
            const nextDone = !st.completed;
            return {
              ...st,
              completed: nextDone,
              completedReps: nextDone ? def.target : 0,
              completedAt: nextDone ? new Date().toISOString() : undefined,
            };
          }),
        { immediateSync: true, autoFinishIfAllDone: true },
      );
    },
    [applyStagesMutation],
  );

  const completeRound = useCallback(
    (roundNumber: number) => {
      triggerHaptic([20, 40, 30]);
      applyStagesMutation(
        (stages, mode) => {
          const defs = MURPH_MODES[mode].stages;
          const targetMap = new Map<string, number>();
          for (const d of defs) {
            if (d.round === roundNumber) {
              targetMap.set(d.id, d.target);
            }
          }
          const nowIso = new Date().toISOString();
          return stages.map((st) => {
            const target = targetMap.get(st.id);
            if (target === undefined) return st;
            return {
              ...st,
              completed: true,
              completedReps: target,
              completedAt: st.completedAt ?? nowIso,
            };
          });
        },
        { immediateSync: true, autoFinishIfAllDone: true },
      );
    },
    [applyStagesMutation],
  );

  const finishWorkout = useCallback(
    (markAllRemainingComplete: boolean) => {
      triggerHaptic([40, 60, 40, 60, 90]);
      applyStagesMutation(
        (stages, mode) => {
          if (!markAllRemainingComplete) return stages;
          const defs = MURPH_MODES[mode].stages;
          const targetMap = new Map(defs.map((d) => [d.id, d.target]));
          const nowIso = new Date().toISOString();
          return stages.map((st) => ({
            ...st,
            completed: true,
            completedReps: targetMap.get(st.id) ?? st.completedReps,
            completedAt: st.completedAt ?? nowIso,
          }));
        },
        { immediateSync: true, forceFinish: true },
      );
    },
    [applyStagesMutation],
  );

  const abandonWorkout = useCallback(async () => {
    const current = latestSessionRef.current;
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    saveActiveSession(null);
    setSession(null);
    setUndoStacks({});
    setSyncState('idle');

    if (current && current.status === 'in_progress') {
      const abandoned: LocalWorkoutSession = {
        ...current,
        status: 'abandoned',
        elapsedMs: Math.max(0, Date.now() - Date.parse(current.startedAt)),
      };
      await syncRemoteSession(abandoned);
    }
  }, []);

  const startNewAfterFinish = useCallback(() => {
    saveActiveSession(null);
    setSession(null);
    setUndoStacks({});
    setSyncState('idle');
  }, []);

  const metrics = useMemo(() => {
    if (!session) return null;
    return computeWorkoutMetrics(session.mode, session.stagesState);
  }, [session]);

  return {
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
  };
}
