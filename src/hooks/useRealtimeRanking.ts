import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchAllSessions, getSupabaseClient } from '../lib/supabase';
import { loadLocalFallbackRanking } from '../lib/storage';
import type { MurphModeId, MurphSessionRecord } from '../types/murph';

export type RealtimeConnectionStatus = 'connecting' | 'live' | 'reconnecting';

function sortSessionsForRanking(list: MurphSessionRecord[]): MurphSessionRecord[] {
  return [...list].sort((a, b) => {
    // 1. Completed athletes always rank ahead of in-progress athletes
    if (a.status === 'completed' && b.status !== 'completed') return -1;
    if (b.status === 'completed' && a.status !== 'completed') return 1;

    // 2. Among completed athletes: fastest time first
    if (a.status === 'completed' && b.status === 'completed') {
      if (a.elapsed_ms !== b.elapsed_ms) return a.elapsed_ms - b.elapsed_ms;
      return Date.parse(a.started_at) - Date.parse(b.started_at);
    }

    // 3. Among in-progress athletes: highest progress % first, then most reps, then earliest start
    if (b.progress_percent !== a.progress_percent) {
      return b.progress_percent - a.progress_percent;
    }
    if (b.completed_reps !== a.completed_reps) {
      return b.completed_reps - a.completed_reps;
    }
    return Date.parse(a.started_at) - Date.parse(b.started_at);
  });
}

export function useRealtimeRanking(modeFilter: MurphModeId | 'all') {
  const [sessions, setSessions] = useState<MurphSessionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] =
    useState<RealtimeConnectionStatus>('connecting');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const loadData = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    const { data, error: fetchError } = await fetchAllSessions();
    if (fetchError) {
      setError(fetchError);
      const fallback = loadLocalFallbackRanking().filter((s) => s.status !== 'abandoned');
      if (fallback.length > 0) {
        setSessions(fallback);
      }
    } else {
      setError(null);
      setSessions(data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData(true);

    const supabase = getSupabaseClient();
    const channel = supabase
      .channel('echo-box-murph-ranking')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'murph_sessions' },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const deletedId = (payload.old as { id?: string })?.id;
            if (!deletedId) return;
            setSessions((prev) => prev.filter((item) => item.id !== deletedId));
            return;
          }

          const incoming = payload.new as MurphSessionRecord | undefined;
          if (!incoming || !incoming.id) return;

          setSessions((prev) => {
            if (incoming.status === 'abandoned') {
              return prev.filter((item) => item.id !== incoming.id);
            }
            const exists = prev.some((item) => item.id === incoming.id);
            if (exists) {
              return prev.map((item) => (item.id === incoming.id ? incoming : item));
            }
            return [incoming, ...prev];
          });
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setConnectionStatus('live');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setConnectionStatus('reconnecting');
        }
      });

    // Periodic safety refresh for wall TV displays running for hours
    const resyncInterval = window.setInterval(() => {
      void loadData(false);
    }, 20000);

    return () => {
      window.clearInterval(resyncInterval);
      void supabase.removeChannel(channel);
    };
  }, [loadData]);

  // Live 1-second tick for active athletes' timers on TV
  const hasActiveAthletes = useMemo(
    () => sessions.some((s) => s.status === 'in_progress'),
    [sessions],
  );

  useEffect(() => {
    if (!hasActiveAthletes) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hasActiveAthletes]);

  const filteredSessions = useMemo(() => {
    const subset =
      modeFilter === 'all' ? sessions : sessions.filter((s) => s.mode === modeFilter);
    return sortSessionsForRanking(subset);
  }, [sessions, modeFilter]);

  const counts = useMemo(() => {
    let active = 0;
    let completed = 0;
    for (const s of filteredSessions) {
      if (s.status === 'completed') completed++;
      else if (s.status === 'in_progress') active++;
    }
    return { total: filteredSessions.length, active, completed };
  }, [filteredSessions]);

  return {
    sessions: filteredSessions,
    allSessionsCount: sessions.length,
    counts,
    loading,
    error,
    connectionStatus,
    nowMs,
    refresh: () => loadData(false),
  };
}
