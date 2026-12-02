import { useState } from 'react';
import {
  ChevronUp,
  ChevronDown,
  Trash2,
  MessageSquare,
  History,
  MoreHorizontal,
  Timer,
  Plus,
  Pencil,
  Check,
} from 'lucide-react';
import { WorkoutExercise, WorkoutSet } from '../../types/workout';
import { SetRow } from './SetRow';
import { Lozenge } from '../ui/badge';
import { MuscleTag } from '../ui/muscle-tag';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerBody,
  DrawerFooter,
} from '../ui/drawer';
import { generateId } from '../../lib/utils';
import { MUSCLE_GROUPS_IT } from '../../data/default-exercises';

interface ExerciseCardProps {
  exerciseIndex: number;
  totalExercises: number;
  exercise: WorkoutExercise;
  bestWeight?: number;
  lastPerformanceSets?: Array<{ weight: number; reps: number; isWarmup?: boolean }>;
  onOpenHistory?: () => void;
  onUpdateExercise: (updated: Partial<WorkoutExercise>) => void;
  onRemoveExercise: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onSetCompleted: (exercise: WorkoutExercise, set: WorkoutSet) => void;
}

const REST_PRESETS = [45, 60, 90, 120, 150, 180];

export function ExerciseCard({
  exerciseIndex,
  totalExercises,
  exercise,
  bestWeight,
  lastPerformanceSets,
  onOpenHistory,
  onUpdateExercise,
  onRemoveExercise,
  onMoveUp,
  onMoveDown,
  onSetCompleted,
}: ExerciseCardProps) {
  const [showNotes, setShowNotes] = useState(Boolean(exercise.notes));
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [isEditingSets, setIsEditingSets] = useState(false);

  const hasNewPR =
    bestWeight !== undefined &&
    bestWeight > 0 &&
    exercise.sets.some((s) => !s.isWarmup && s.completed && s.weight > bestWeight);

  const cleanExerciseName = exercise.name.replace(/\s*\([^)]*\)\s*$/, '').trim();

  const totalWarmups = exercise.sets.filter((s) => s.isWarmup).length;
  let warmupCount = 0;
  let workingCount = 0;
  const setLabels = exercise.sets.map((s) => {
    if (s.isWarmup) {
      warmupCount++;
      return totalWarmups > 1 ? `R${warmupCount}` : 'R';
    } else {
      workingCount++;
      return String(workingCount);
    }
  });

  const handleCycleRest = () => {
    const current = exercise.restSeconds || 90;
    const currentIndex = REST_PRESETS.indexOf(current);
    const next =
      currentIndex === -1 || currentIndex === REST_PRESETS.length - 1
        ? REST_PRESETS[0]
        : REST_PRESETS[currentIndex + 1];
    onUpdateExercise({ restSeconds: next });
  };

  const handleAddSet = () => {
    const nextSetIdx = exercise.sets.length;
    const lastSet = exercise.sets[exercise.sets.length - 1];
    const prevWorkoutSet =
      lastPerformanceSets?.[nextSetIdx] ||
      (lastPerformanceSets && lastPerformanceSets.length > 0
        ? lastPerformanceSets[lastPerformanceSets.length - 1]
        : undefined);

    const defaultWeight =
      lastSet && lastSet.weight > 0
        ? lastSet.weight
        : prevWorkoutSet && prevWorkoutSet.weight > 0
        ? prevWorkoutSet.weight
        : bestWeight || 0;

    const defaultReps =
      lastSet && lastSet.reps > 0
        ? lastSet.reps
        : prevWorkoutSet && prevWorkoutSet.reps > 0
        ? prevWorkoutSet.reps
        : 8;

    const newSet: WorkoutSet = {
      id: generateId(),
      weight: defaultWeight,
      reps: defaultReps,
      completed: false,
    };

    onUpdateExercise({
      sets: [...exercise.sets, newSet],
    });
  };

  const handleUpdateSet = (setId: string, patch: Partial<WorkoutSet>) => {
    onUpdateExercise({
      sets: exercise.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
    });
  };

  const handleToggleComplete = (set: WorkoutSet, autoFilled?: { weight: number; reps: number }) => {
    const nextCompleted = !set.completed;
    const completedAt = nextCompleted ? Date.now() : undefined;

    const weight =
      nextCompleted && autoFilled && set.weight === 0 ? autoFilled.weight : set.weight;
    const reps =
      nextCompleted && autoFilled && set.reps === 0 ? autoFilled.reps : set.reps;

    const updatedSet: WorkoutSet = {
      ...set,
      weight,
      reps,
      completed: nextCompleted,
      completedAt,
    };

    onUpdateExercise({
      sets: exercise.sets.map((s) => (s.id === set.id ? updatedSet : s)),
    });

    if (nextCompleted) {
      onSetCompleted(exercise, updatedSet);
    }
  };

  const handleDeleteSet = (setId: string) => {
    if (exercise.sets.length <= 1) return;
    onUpdateExercise({
      sets: exercise.sets.filter((s) => s.id !== setId),
    });
  };

  return (
    <>
      <Card elevation="default" className="p-4 space-y-3">
        {/* Card Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono text-muted-foreground tabular-nums">
                {exerciseIndex + 1}.
              </span>
              {onOpenHistory ? (
                <button
                  type="button"
                  onClick={onOpenHistory}
                  className="text-base leading-5 font-semibold text-foreground hover:text-primary text-left transition-colors cursor-pointer"
                >
                  {cleanExerciseName}
                </button>
              ) : (
                <h2 className="text-base leading-5 font-semibold text-foreground m-0">
                  {cleanExerciseName}
                </h2>
              )}
              <MuscleTag muscleGroup={exercise.muscleGroup} />
            </div>

            {/* Subheader Metadata & Quick Controls */}
            <div className="flex items-center gap-2 flex-wrap">
              {bestWeight !== undefined && bestWeight > 0 && (
                <button
                  type="button"
                  onClick={onOpenHistory}
                  disabled={!onOpenHistory}
                  className="text-xs text-muted-foreground hover:text-foreground font-mono tabular-nums cursor-pointer disabled:cursor-default"
                >
                  Record: {bestWeight} kg
                </button>
              )}

              {hasNewPR && (
                <Lozenge variant="success">Nuovo record</Lozenge>
              )}

              <Button
                type="button"
                variant="default"
                size="compact"
                onClick={handleCycleRest}
                className="font-mono tabular-nums"
                title="Cambia intervallo di pausa"
              >
                <Timer className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>{exercise.restSeconds || 90}s</span>
              </Button>

              {(showNotes || exercise.notes) && (
                <Button
                  type="button"
                  variant="subtle"
                  size="compact"
                  aria-pressed={showNotes}
                  onClick={() => setShowNotes(!showNotes)}
                >
                  <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Note</span>
                </Button>
              )}
            </div>
          </div>

          <Button
            type="button"
            variant="subtle"
            size="iconSm"
            onClick={() => setOptionsOpen(true)}
            aria-label={`Opzioni per ${cleanExerciseName}`}
          >
            <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </div>

        {/* Notes field */}
        {showNotes && (
          <div>
            <Input
              type="text"
              aria-label={`Note per ${cleanExerciseName}`}
              placeholder="Note di esecuzione o impostazione macchinario"
              value={exercise.notes || ''}
              onChange={(e) => onUpdateExercise({ notes: e.target.value })}
            />
          </div>
        )}

        {/* Sets Table */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 px-2 pb-1 border-b border-border text-xs font-semibold text-muted-foreground select-none">
            <div className="w-9 text-center">Serie</div>
            <div className="w-16 text-center">Prec.</div>
            <div className="flex-1 text-center">Kg</div>
            <div className="flex-1 text-center">Rip.</div>
            <div className="w-10 text-center">Fatto</div>
            {isEditingSets && exercise.sets.length > 1 && <div className="w-8 shrink-0" />}
          </div>

          <div className="space-y-1.5">
            {exercise.sets.map((set, setIdx) => {
              const prevSet = lastPerformanceSets?.[setIdx];
              const precedingSet = setIdx > 0 ? exercise.sets[setIdx - 1] : undefined;
              const lastPrevReps =
                lastPerformanceSets && lastPerformanceSets.length > 0
                  ? lastPerformanceSets[lastPerformanceSets.length - 1].reps
                  : undefined;
              const fallbackWeight =
                precedingSet && precedingSet.weight > 0 ? precedingSet.weight : bestWeight;
              const fallbackReps =
                precedingSet && precedingSet.reps > 0
                  ? precedingSet.reps
                  : lastPrevReps && lastPrevReps > 0
                  ? lastPrevReps
                  : 8;

              return (
                <SetRow
                  key={set.id}
                  setIndex={setIdx + 1}
                  setLabel={setLabels[setIdx]}
                  set={set}
                  prevWeight={prevSet?.weight}
                  prevReps={prevSet?.reps}
                  fallbackWeight={fallbackWeight}
                  fallbackReps={fallbackReps}
                  canDelete={isEditingSets && exercise.sets.length > 1}
                  onUpdate={(patch) => handleUpdateSet(set.id, patch)}
                  onToggleComplete={(autoFilled) => handleToggleComplete(set, autoFilled)}
                  onDelete={() => handleDeleteSet(set.id)}
                />
              );
            })}
          </div>
        </div>

        {/* Add Set Action (visible only in edit mode) */}
        {isEditingSets && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={handleAddSet}
              className="flex-1"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Aggiungi serie</span>
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setIsEditingSets(false)}
            >
              <Check className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Fine</span>
            </Button>
          </div>
        )}
      </Card>

      {/* Exercise Options Bottom Drawer */}
      <Drawer open={optionsOpen} onOpenChange={setOptionsOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{cleanExerciseName}</DrawerTitle>
            <DrawerDescription>
              {MUSCLE_GROUPS_IT[exercise.muscleGroup] || exercise.muscleGroup} · {exercise.sets.length} serie · Pausa {exercise.restSeconds || 90}s
            </DrawerDescription>
          </DrawerHeader>

          <DrawerBody className="space-y-4">
            {/* Move Up / Down */}
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="default"
                disabled={exerciseIndex === 0}
                onClick={() => {
                  onMoveUp();
                  setOptionsOpen(false);
                }}
              >
                <ChevronUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Sposta su</span>
              </Button>
              <Button
                type="button"
                variant="default"
                disabled={exerciseIndex === totalExercises - 1}
                onClick={() => {
                  onMoveDown();
                  setOptionsOpen(false);
                }}
              >
                <ChevronDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Sposta giù</span>
              </Button>
            </div>

            {/* Rest Time Presets in sunken well */}
            <div className="rounded-xl bg-muted p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-muted-foreground">Tempo di pausa</span>
                <span className="font-mono font-semibold text-foreground tabular-nums">
                  {exercise.restSeconds || 90}s
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {REST_PRESETS.map((seconds) => (
                  <Button
                    key={seconds}
                    type="button"
                    variant="default"
                    size="compact"
                    aria-pressed={(exercise.restSeconds || 90) === seconds}
                    onClick={() => onUpdateExercise({ restSeconds: seconds })}
                    className="font-mono tabular-nums"
                  >
                    {seconds}s
                  </Button>
                ))}
              </div>
            </div>

            {/* Notes, Edit Sets & History */}
            <div className="space-y-2">
              <Button
                type="button"
                variant="default"
                onClick={() => {
                  setIsEditingSets((prev) => !prev);
                  setOptionsOpen(false);
                }}
                className="w-full justify-start"
              >
                <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>{isEditingSets ? 'Fine modifica serie' : 'Modifica'}</span>
              </Button>

              <Button
                type="button"
                variant="default"
                onClick={() => {
                  setShowNotes(true);
                  setOptionsOpen(false);
                }}
                className="w-full justify-start"
              >
                <MessageSquare className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>{exercise.notes ? 'Modifica note' : 'Aggiungi note'}</span>
              </Button>

              {onOpenHistory && (
                <Button
                  type="button"
                  variant="default"
                  onClick={() => {
                    setOptionsOpen(false);
                    onOpenHistory();
                  }}
                  className="w-full justify-start"
                >
                  <History className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Vedi storico esercizio</span>
                </Button>
              )}

              <Button
                type="button"
                variant="default"
                onClick={() => {
                  setOptionsOpen(false);
                  onRemoveExercise();
                }}
                className="w-full justify-start"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Rimuovi esercizio</span>
              </Button>
            </div>
          </DrawerBody>

          <DrawerFooter>
            <Button type="button" variant="default" onClick={() => setOptionsOpen(false)}>
              Chiudi
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </>
  );
}
