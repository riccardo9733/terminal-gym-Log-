import { useState, useEffect } from 'react';
import { Check, X } from 'lucide-react';
import { WorkoutSet } from '../../types/workout';
import { cn } from '../../lib/utils';

interface SetRowProps {
  setIndex: number;
  setLabel: string;
  set: WorkoutSet;
  prevWeight?: number;
  prevReps?: number;
  fallbackWeight?: number;
  fallbackReps?: number;
  canDelete?: boolean;
  onUpdate: (updated: Partial<WorkoutSet>) => void;
  onToggleComplete: (autoFilled?: { weight: number; reps: number }) => void;
  onDelete?: () => void;
}

export function SetRow({
  setLabel,
  set,
  prevWeight,
  prevReps,
  fallbackWeight,
  fallbackReps,
  canDelete,
  onUpdate,
  onToggleComplete,
  onDelete,
}: SetRowProps) {
  const effectivePrevWeight = prevWeight !== undefined && prevWeight > 0 ? prevWeight : fallbackWeight;
  const effectivePrevReps = prevReps !== undefined && prevReps > 0 ? prevReps : fallbackReps;

  const [weightText, setWeightText] = useState(set.weight === 0 ? '' : String(set.weight).replace('.', ','));
  const [repsText, setRepsText] = useState(set.reps === 0 ? '' : String(set.reps));

  useEffect(() => {
    const parsed = parseFloat(weightText.replace(',', '.'));
    const normalizedCurrent = isNaN(parsed) ? 0 : parsed;
    if (normalizedCurrent !== set.weight) {
      setWeightText(set.weight === 0 ? '' : String(set.weight).replace('.', ','));
    }
  }, [set.weight]);

  useEffect(() => {
    const parsed = parseInt(repsText, 10);
    const normalizedCurrent = isNaN(parsed) ? 0 : parsed;
    if (normalizedCurrent !== set.reps) {
      setRepsText(set.reps === 0 ? '' : String(set.reps));
    }
  }, [set.reps]);

  const handleApplyPrev = () => {
    if (effectivePrevWeight !== undefined && effectivePrevReps !== undefined) {
      onUpdate({ weight: effectivePrevWeight, reps: effectivePrevReps });
    }
  };

  const handleToggle = () => {
    if (!set.completed) {
      const autoWeight =
        set.weight > 0
          ? set.weight
          : effectivePrevWeight !== undefined && effectivePrevWeight > 0
          ? effectivePrevWeight
          : 0;

      const autoReps =
        set.reps > 0
          ? set.reps
          : effectivePrevReps !== undefined && effectivePrevReps > 0
          ? effectivePrevReps
          : autoWeight > 0
          ? 8
          : 0;

      onToggleComplete({ weight: autoWeight, reps: autoReps });
    } else {
      onToggleComplete();
    }
  };

  return (
    <div
      className={cn(
        'flex items-center gap-1.5 py-1.5 px-2 rounded-md border transition-colors duration-100',
        set.completed
          ? 'bg-success-bg border-success'
          : set.isWarmup
          ? 'bg-warning-bg border-warning'
          : 'bg-background border-transparent'
      )}
    >
      {/* 1. Set indicator / Warmup toggle */}
      <button
        type="button"
        onClick={() => onUpdate({ isWarmup: !set.isWarmup })}
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-sm text-xs font-semibold font-mono transition-colors border select-none tabular-nums cursor-pointer',
          set.completed
            ? 'bg-success-bold text-white border-success-bold'
            : set.isWarmup
            ? 'bg-background text-warning-text border-warning'
            : 'bg-muted text-muted-foreground border-border hover:bg-accent hover:text-foreground'
        )}
        title={set.isWarmup ? 'Imposta come serie allenante' : 'Imposta come riscaldamento'}
        aria-label={set.isWarmup ? 'Serie di riscaldamento, tocca per cambiare' : `Serie ${setLabel}, tocca per impostare riscaldamento`}
      >
        {setLabel}
      </button>

      {/* 2. Previous performance autofill */}
      <div className="w-16 shrink-0 flex items-center justify-center">
        {prevWeight !== undefined && prevReps !== undefined ? (
          <button
            type="button"
            onClick={handleApplyPrev}
            className="w-full h-9 px-1 rounded-sm bg-accent hover:bg-accent-pressed transition-colors text-xs font-mono font-medium text-foreground tabular-nums select-none truncate text-center cursor-pointer"
            title={`Copia ${prevWeight} kg × ${prevReps} rip.`}
          >
            {prevWeight}×{prevReps}
          </button>
        ) : fallbackWeight !== undefined && fallbackWeight > 0 && fallbackReps !== undefined ? (
          <button
            type="button"
            onClick={handleApplyPrev}
            className="w-full h-9 px-1 rounded-sm border border-dashed border-border bg-transparent hover:bg-accent transition-colors text-xs font-mono text-muted-foreground hover:text-foreground tabular-nums select-none truncate text-center cursor-pointer"
            title={`Copia serie precedente: ${fallbackWeight} kg × ${fallbackReps} rip.`}
          >
            {fallbackWeight}×{fallbackReps}
          </button>
        ) : (
          <span className="text-xs font-mono text-subtlest tabular-nums select-none text-center">
            —
          </span>
        )}
      </div>

      {/* 3. Weight input (supports comma & dot) */}
      <div className="flex-1 min-w-0">
        <input
          type="text"
          inputMode="decimal"
          enterKeyHint="next"
          aria-label={`Carico in kg per serie ${setLabel}`}
          placeholder={
            effectivePrevWeight !== undefined && effectivePrevWeight > 0
              ? String(effectivePrevWeight).replace('.', ',')
              : '0'
          }
          value={weightText}
          onChange={(e) => {
            const raw = e.target.value.replace(/[^0-9.,]/g, '');
            setWeightText(raw);
            const val = parseFloat(raw.replace(',', '.'));
            onUpdate({ weight: isNaN(val) ? 0 : val });
          }}
          className={cn(
            'h-9 w-full rounded-md border px-2 text-center font-mono text-sm font-medium text-foreground tabular-nums placeholder:text-subtlest focus-visible:outline-none focus-visible:border-ring',
            set.completed
              ? 'border-success bg-background'
              : 'border-input bg-background hover:bg-input-hover focus-visible:bg-background'
          )}
        />
      </div>

      {/* 4. Reps input */}
      <div className="flex-1 min-w-0">
        <input
          type="text"
          inputMode="numeric"
          enterKeyHint="done"
          aria-label={`Ripetizioni per serie ${setLabel}`}
          placeholder={
            effectivePrevReps !== undefined && effectivePrevReps > 0
              ? String(effectivePrevReps)
              : '0'
          }
          value={repsText}
          onChange={(e) => {
            const raw = e.target.value.replace(/[^0-9]/g, '');
            setRepsText(raw);
            const val = parseInt(raw, 10);
            onUpdate({ reps: isNaN(val) ? 0 : val });
          }}
          className={cn(
            'h-9 w-full rounded-md border px-2 text-center font-mono text-sm font-medium text-foreground tabular-nums placeholder:text-subtlest focus-visible:outline-none focus-visible:border-ring',
            set.completed
              ? 'border-success bg-background'
              : 'border-input bg-background hover:bg-input-hover focus-visible:bg-background'
          )}
        />
      </div>

      {/* 5. Complete toggle */}
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={set.completed}
        aria-label={set.completed ? 'Segna serie come non completata' : 'Segna serie come completata'}
        className={cn(
          'flex h-9 w-10 shrink-0 items-center justify-center rounded-md border transition-colors duration-100 select-none cursor-pointer',
          set.completed
            ? 'bg-success-bold border-success-bold text-white hover:opacity-90'
            : 'bg-background border-input text-muted-foreground hover:bg-accent hover:text-foreground'
        )}
      >
        <Check className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
      </button>

      {/* 6. Delete set */}
      {canDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label="Elimina serie"
          className="h-8 w-8 shrink-0 flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-danger-text rounded-md transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
