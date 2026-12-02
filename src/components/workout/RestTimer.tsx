import { Timer, Pause, Play, X } from 'lucide-react';
import { formatDuration } from '../../lib/utils';
import { Button } from '../ui/button';

interface RestTimerProps {
  remainingSeconds: number;
  totalSeconds: number;
  isRunning: boolean;
  isActive: boolean;
  onStart: (seconds: number) => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
  onAddSeconds: (delta: number) => void;
}

export function RestTimer({
  remainingSeconds,
  totalSeconds,
  isRunning,
  isActive,
  onPause,
  onResume,
  onReset,
  onAddSeconds,
}: RestTimerProps) {
  if (!isActive) {
    return null;
  }

  const total = Math.max(totalSeconds, 1);
  const ratio = Math.max(0, Math.min(1, remainingSeconds / total));
  const progressPercent = Math.round(ratio * 100);

  return (
    <div
      role="status"
      aria-live="polite"
      className="relative border-t border-border bg-popover shadow-overlay font-sans select-none"
    >
      {/* Top progress track */}
      <div className="h-0.5 w-full bg-accent">
        <div
          className="h-full bg-warning transition-all duration-200"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="flex h-12 items-center justify-between gap-2 px-4">
        <div className="flex items-center gap-2 shrink-0">
          <Timer className="h-4 w-4 text-warning" strokeWidth={1.75} aria-hidden="true" />
          <span className="text-xs font-medium text-muted-foreground">Pausa</span>
          <span className="text-base font-semibold font-mono text-warning-text tabular-nums">
            {formatDuration(remainingSeconds)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={() => onAddSeconds(-15)}
            className="font-mono tabular-nums"
            aria-label="Sottrai 15 secondi"
          >
            -15s
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={() => onAddSeconds(15)}
            className="font-mono tabular-nums"
            aria-label="Aggiungi 15 secondi"
          >
            +15s
          </Button>
          <Button
            type="button"
            variant={isRunning ? 'default' : 'warning'}
            size="iconSm"
            onClick={isRunning ? onPause : onResume}
            aria-label={isRunning ? 'Metti in pausa' : 'Riprendi timer'}
          >
            {isRunning ? (
              <Pause className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </Button>
          <Button
            type="button"
            variant="subtle"
            size="iconSm"
            onClick={onReset}
            aria-label="Salta pausa"
          >
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
