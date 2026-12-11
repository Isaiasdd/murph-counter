import { memo, useEffect, useState } from 'react';
import { formatDuration } from '../lib/time';

interface LiveClockProps {
  startedAt: string;
  running: boolean;
  frozenElapsedMs?: number;
  includeTenths?: boolean;
  className?: string;
}

export const LiveClock = memo(function LiveClock({
  startedAt,
  running,
  frozenElapsedMs = 0,
  includeTenths = false,
  className = '',
}: LiveClockProps) {
  const [elapsedMs, setElapsedMs] = useState<number>(() =>
    running ? Math.max(0, Date.now() - Date.parse(startedAt)) : frozenElapsedMs,
  );

  useEffect(() => {
    if (!running) {
      setElapsedMs(frozenElapsedMs);
      return;
    }

    const startEpoch = Date.parse(startedAt);
    const update = () => {
      setElapsedMs(Math.max(0, Date.now() - startEpoch));
    };

    update();
    const interval = window.setInterval(update, includeTenths ? 200 : 1000);
    return () => window.clearInterval(interval);
  }, [startedAt, running, frozenElapsedMs, includeTenths]);

  return (
    <span className={`tabular-nums ${className}`} aria-live="off">
      {formatDuration(elapsedMs, includeTenths)}
    </span>
  );
});
