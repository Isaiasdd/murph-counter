import type {
  MurphModeConfig,
  MurphModeId,
  StageDefinition,
  StageProgress,
} from '../types/murph';

function buildStraightStages(
  runDistance: string,
  pullups: number,
  pushups: number,
  squats: number,
): StageDefinition[] {
  return [
    {
      id: 'run-1',
      index: 0,
      type: 'run',
      label: `Corrida ${runDistance}`,
      shortLabel: `Corrida ${runDistance}`,
      distanceLabel: runDistance,
      target: 1,
    },
    {
      id: 'pullups',
      index: 1,
      type: 'exercise',
      exercise: 'pullups',
      label: 'Pull-ups',
      shortLabel: `${pullups} Pull-ups`,
      target: pullups,
    },
    {
      id: 'pushups',
      index: 2,
      type: 'exercise',
      exercise: 'pushups',
      label: 'Push-ups',
      shortLabel: `${pushups} Push-ups`,
      target: pushups,
    },
    {
      id: 'squats',
      index: 3,
      type: 'exercise',
      exercise: 'squats',
      label: 'Air Squats',
      shortLabel: `${squats} Air Squats`,
      target: squats,
    },
    {
      id: 'run-2',
      index: 4,
      type: 'run',
      label: `Corrida Final ${runDistance}`,
      shortLabel: `Corrida ${runDistance}`,
      distanceLabel: runDistance,
      target: 1,
      isFinalRun: true,
    },
  ];
}

function buildRoundStages(
  rounds: number,
  pullupsPerRound: number,
  pushupsPerRound: number,
  squatsPerRound: number,
): StageDefinition[] {
  const stages: StageDefinition[] = [
    {
      id: 'run-1',
      index: 0,
      type: 'run',
      label: 'Corrida 1,6 km',
      shortLabel: 'Corrida 1,6 km',
      distanceLabel: '1,6 km',
      target: 1,
    },
  ];

  let idx = 1;
  for (let r = 1; r <= rounds; r++) {
    stages.push(
      {
        id: `r${r}-pullups`,
        index: idx++,
        type: 'exercise',
        exercise: 'pullups',
        round: r,
        totalRounds: rounds,
        label: `Round ${r}/${rounds} • Pull-ups`,
        shortLabel: `${pullupsPerRound} Pull-ups`,
        target: pullupsPerRound,
      },
      {
        id: `r${r}-pushups`,
        index: idx++,
        type: 'exercise',
        exercise: 'pushups',
        round: r,
        totalRounds: rounds,
        label: `Round ${r}/${rounds} • Push-ups`,
        shortLabel: `${pushupsPerRound} Push-ups`,
        target: pushupsPerRound,
      },
      {
        id: `r${r}-squats`,
        index: idx++,
        type: 'exercise',
        exercise: 'squats',
        round: r,
        totalRounds: rounds,
        label: `Round ${r}/${rounds} • Air Squats`,
        shortLabel: `${squatsPerRound} Air Squats`,
        target: squatsPerRound,
      },
    );
  }

  stages.push({
    id: 'run-2',
    index: idx,
    type: 'run',
    label: 'Corrida Final 1,6 km',
    shortLabel: 'Corrida Final 1,6 km',
    distanceLabel: '1,6 km',
    target: 1,
    isFinalRun: true,
  });

  return stages;
}

export const MURPH_MODES: Record<MurphModeId, MurphModeConfig> = {
  murph_completo: {
    id: 'murph_completo',
    name: 'Murph Completo',
    shortName: 'Completo',
    runDistance: '1,6 km',
    roundsCount: null,
    summaryLines: [
      'Corrida: 1,6 km',
      '100 Pull-ups',
      '200 Push-ups',
      '300 Air Squats',
      'Corrida: 1,6 km',
    ],
    totalReps: 600,
    stages: buildStraightStages('1,6 km', 100, 200, 300),
  },
  murph_5_rounds: {
    id: 'murph_5_rounds',
    name: 'Murph Completo — 5 Rounds',
    shortName: '5 Rounds',
    badge: 'Em Rounds',
    runDistance: '1,6 km',
    roundsCount: 5,
    summaryLines: [
      'Corrida: 1,6 km',
      '5x 20 Pull-ups',
      '5x 40 Push-ups',
      '5x 60 Air Squats',
      'Corrida: 1,6 km',
    ],
    totalReps: 600,
    stages: buildRoundStages(5, 20, 40, 60),
  },
  murph_10_rounds: {
    id: 'murph_10_rounds',
    name: 'Murph Completo — 10 Rounds',
    shortName: '10 Rounds',
    badge: 'Em Rounds',
    runDistance: '1,6 km',
    roundsCount: 10,
    summaryLines: [
      'Corrida: 1,6 km',
      '10x 10 Pull-ups',
      '10x 20 Push-ups',
      '10x 30 Air Squats',
      'Corrida: 1,6 km',
    ],
    totalReps: 600,
    stages: buildRoundStages(10, 10, 20, 30),
  },
  meio_murph: {
    id: 'meio_murph',
    name: 'Meio Murph',
    shortName: 'Meio Murph',
    runDistance: '800 m',
    roundsCount: null,
    summaryLines: [
      'Corrida: 800 m',
      '50 Pull-ups',
      '100 Push-ups',
      '150 Air Squats',
      'Corrida: 800 m',
    ],
    totalReps: 300,
    stages: buildStraightStages('800 m', 50, 100, 150),
  },
};

export const MURPH_MODE_LIST: MurphModeConfig[] = [
  MURPH_MODES.murph_completo,
  MURPH_MODES.murph_5_rounds,
  MURPH_MODES.murph_10_rounds,
  MURPH_MODES.meio_murph,
];

export function createInitialStagesState(mode: MurphModeId): StageProgress[] {
  return MURPH_MODES[mode].stages.map((stage) => ({
    id: stage.id,
    completedReps: 0,
    completed: false,
  }));
}

export interface WorkoutMetrics {
  completedReps: number;
  totalReps: number;
  remainingReps: number;
  completedStages: number;
  totalStages: number;
  progressPercent: number;
  currentStageIndex: number;
  currentStageLabel: string;
  allDone: boolean;
}

export function computeWorkoutMetrics(
  mode: MurphModeId,
  stagesState: StageProgress[],
): WorkoutMetrics {
  const config = MURPH_MODES[mode];
  const stages = config.stages;

  const stateMap = new Map<string, StageProgress>();
  for (const s of stagesState) {
    stateMap.set(s.id, s);
  }

  let completedReps = 0;
  let completedStages = 0;
  let run1Done = false;
  let run2Done = false;
  let firstIncompleteIndex = -1;

  for (let i = 0; i < stages.length; i++) {
    const def = stages[i];
    const st = stateMap.get(def.id);
    const done = Boolean(st?.completed);

    if (done) {
      completedStages++;
    } else if (firstIncompleteIndex === -1) {
      firstIncompleteIndex = i;
    }

    if (def.type === 'run') {
      if (i === 0 && done) run1Done = true;
      if (def.isFinalRun && done) run2Done = true;
    } else {
      const reps = done ? def.target : Math.min(def.target, Math.max(0, st?.completedReps ?? 0));
      completedReps += reps;
    }
  }

  const allDone = completedStages === stages.length;
  const runWeight = (run1Done ? 15 : 0) + (run2Done ? 15 : 0);
  const exerciseWeight = config.totalReps > 0 ? (completedReps / config.totalReps) * 70 : 0;
  const progressPercent = allDone
    ? 100
    : Math.min(99, Math.round(runWeight + exerciseWeight));

  const currentStageIndex = allDone ? stages.length - 1 : firstIncompleteIndex;
  const currentStageLabel = allDone
    ? 'Finalizado'
    : stages[currentStageIndex]?.label ?? 'Corrida inicial';

  return {
    completedReps,
    totalReps: config.totalReps,
    remainingReps: Math.max(0, config.totalReps - completedReps),
    completedStages,
    totalStages: stages.length,
    progressPercent,
    currentStageIndex,
    currentStageLabel,
    allDone,
  };
}
