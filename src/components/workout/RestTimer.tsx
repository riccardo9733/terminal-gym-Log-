import { formatDuration, cn } from '../../lib/utils';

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
  // When timer is not active, render nothing (0px height, zero layout shift)
  if (!isActive) {
    return null;
  }

  // Calculate filled vs empty blocks for compact ASCII progress track
  const total = Math.max(totalSeconds, 1);
  const ratio = Math.max(0, Math.min(1, remainingSeconds / total));
  const totalBlocks = 8;
  const filledBlocks = Math.max(0, Math.min(totalBlocks, Math.round(ratio * totalBlocks)));
  const asciiTrack = '█'.repeat(filledBlocks) + '░'.repeat(totalBlocks - filledBlocks);

  return (
    <div className="h-12 px-3 border-t border-b border-warning/40 bg-card/95 backdrop-blur-md flex items-center justify-between gap-2 font-mono select-none">
      {/* Left: Indicator + Big Countdown */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="text-[11px] text-warning font-bold">⏱ REST</span>
        <span className="text-base font-black font-mono tracking-tight text-warning tabular-nums">
          {formatDuration(remainingSeconds)}
        </span>
      </div>

      {/* Center: Compact ASCII Progress Track */}
      <div className="hidden min-[400px]:flex items-center gap-1.5 text-[10px] text-warning font-mono tabular-nums shrink-0">
        <span className="tracking-tighter opacity-80">{asciiTrack}</span>
        <span className="text-[9px] font-bold opacity-75">{Math.round(ratio * 100)}%</span>
      </div>

      {/* Right: 1-Tap Tactical Controls with Ergonomic Touch Targets */}
      <div className="flex items-center gap-1.5 text-xs font-mono shrink-0">
        <button
          type="button"
          onClick={() => onAddSeconds(-15)}
          className="h-8 min-w-[36px] px-2 rounded-[2px] border border-border bg-secondary/80 text-foreground hover:border-warning/50 active:scale-95 transition-all font-bold tabular-nums"
          title="Sottrai 15s"
        >
          -15s
        </button>
        <button
          type="button"
          onClick={() => onAddSeconds(15)}
          className="h-8 min-w-[36px] px-2 rounded-[2px] border border-border bg-secondary/80 text-foreground hover:border-warning/50 active:scale-95 transition-all font-bold tabular-nums"
          title="Aggiungi 15s"
        >
          +15s
        </button>
        <button
          type="button"
          onClick={isRunning ? onPause : onResume}
          className={cn(
            'h-8 w-8 rounded-[2px] border font-bold active:scale-95 transition-all flex items-center justify-center',
            isRunning
              ? 'border-border bg-secondary/80 text-foreground hover:border-warning/50'
              : 'border-warning/60 bg-warning/20 text-warning'
          )}
          title={isRunning ? 'Pausa' : 'Riprendi'}
        >
          {isRunning ? '⏸' : '▶'}
        </button>

        {/* Isolated Skip Button with Distinct Safety Spacing */}
        <div className="pl-1.5 ml-1 border-l border-border/70 flex items-center">
          <button
            type="button"
            onClick={onReset}
            className="h-8 px-2 rounded-[2px] border border-destructive/50 bg-destructive/10 text-destructive font-bold hover:bg-destructive/20 active:scale-95 transition-all text-[11px]"
            title="Salta / chiudi recupero"
          >
            [✕]
          </button>
        </div>
      </div>
    </div>
  );
}
