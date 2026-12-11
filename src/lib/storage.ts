import type { LocalWorkoutSession, MurphSessionRecord } from '../types/murph';

const CLIENT_TOKEN_KEY = 'echobox_murph_client_token_v1';
const ACTIVE_SESSION_KEY = 'echobox_murph_active_session_v1';
const LAST_NAME_KEY = 'echobox_murph_last_name_v1';
const LOCAL_HISTORY_KEY = 'echobox_murph_local_history_v1';

export function getOrCreateClientToken(): string {
  try {
    const existing = localStorage.getItem(CLIENT_TOKEN_KEY);
    if (existing && existing.length >= 16) return existing;
    const generated =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(CLIENT_TOKEN_KEY, generated);
    return generated;
  } catch {
    return `fallback-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

export function loadActiveSession(): LocalWorkoutSession | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LocalWorkoutSession;
  } catch {
    return null;
  }
}

export function saveActiveSession(session: LocalWorkoutSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(ACTIVE_SESSION_KEY);
      return;
    }
    localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLastAthleteName(): string {
  try {
    return localStorage.getItem(LAST_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveLastAthleteName(name: string): void {
  try {
    localStorage.setItem(LAST_NAME_KEY, name.trim());
  } catch {
    // Ignore
  }
}

export function loadLocalFallbackRanking(): MurphSessionRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_HISTORY_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as MurphSessionRecord[];
  } catch {
    return [];
  }
}

export function upsertLocalFallbackSession(record: MurphSessionRecord): void {
  try {
    const list = loadLocalFallbackRanking();
    const index = list.findIndex((item) => item.id === record.id);
    if (index >= 0) {
      list[index] = record;
    } else {
      list.unshift(record);
    }
    localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    // Ignore
  }
}
