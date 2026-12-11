export type MurphModeId =
  | 'murph_completo'
  | 'murph_5_rounds'
  | 'murph_10_rounds'
  | 'meio_murph';

export type StageType = 'run' | 'exercise';

export type ExerciseKind = 'pullups' | 'pushups' | 'squats';

export type SessionStatus = 'in_progress' | 'completed' | 'abandoned';

export interface StageDefinition {
  id: string;
  index: number;
  type: StageType;
  exercise?: ExerciseKind;
  round?: number;
  totalRounds?: number;
  label: string;
  shortLabel: string;
  distanceLabel?: string;
  target: number;
  isFinalRun?: boolean;
}

export interface StageProgress {
  id: string;
  completedReps: number;
  completed: boolean;
  completedAt?: string;
}

export interface MurphModeConfig {
  id: MurphModeId;
  name: string;
  shortName: string;
  badge?: string;
  runDistance: string;
  roundsCount: number | null;
  summaryLines: string[];
  totalReps: number;
  stages: StageDefinition[];
}

export interface MurphSessionRecord {
  id: string;
  athlete_name: string;
  mode: MurphModeId;
  status: SessionStatus;
  started_at: string;
  finished_at: string | null;
  elapsed_ms: number;
  current_stage_index: number;
  current_stage_label: string;
  completed_stages: number;
  total_stages: number;
  completed_reps: number;
  total_reps: number;
  progress_percent: number;
  stages_state: StageProgress[];
  updated_at?: string;
}

export interface LocalWorkoutSession {
  id: string;
  athleteName: string;
  mode: MurphModeId;
  status: SessionStatus;
  startedAt: string;
  finishedAt: string | null;
  elapsedMs: number;
  stagesState: StageProgress[];
  syncedToRemote: boolean;
}
