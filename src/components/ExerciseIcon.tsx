import type { ExerciseKind, StageType } from '../types/murph';

interface ExerciseIconProps {
  type: StageType;
  exercise?: ExerciseKind;
  className?: string;
}

export function ExerciseIcon({ type, exercise, className = 'h-6 w-6' }: ExerciseIconProps) {
  if (type === 'run') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <circle cx="15.5" cy="4.5" r="2" />
        <path d="M9.5 9.5 13 8l2.5 3 3.5 1" />
        <path d="m13 8-2.5 5.5 3.5 2.5-1.5 5" />
        <path d="m10.5 13.5-4.5 2.5-2 3.5" />
      </svg>
    );
  }

  if (exercise === 'pullups') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M3 4h18" />
        <path d="M5 4v16" />
        <path d="M19 4v16" />
        <circle cx="12" cy="8.5" r="1.8" />
        <path d="M8.5 4v3.5l3.5 3 3.5-3V4" />
        <path d="M12 10.5v5.5" />
        <path d="m10 20 2-4 2 4" />
      </svg>
    );
  }

  if (exercise === 'pushups') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <circle cx="18.5" cy="11" r="1.8" />
        <path d="M4 17h16" />
        <path d="m4.5 17 3.5-3.5 7.5-.5" />
        <path d="m15.5 13 1.5 4" />
        <path d="m11.5 13.3.5 3.7" />
      </svg>
    );
  }

  // Air Squats
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="5" r="2" />
      <path d="M12 7.5 10 13h5.5l1.5 7" />
      <path d="m10 13-2.5 3.5L9 20" />
      <path d="m11.5 9.5 5 1" />
    </svg>
  );
}
