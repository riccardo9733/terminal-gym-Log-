import { useState, useEffect } from 'react';
import { Plus, Trash2, Check } from 'lucide-react';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerBody,
  DrawerFooter,
} from '../ui/drawer';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { MuscleTag } from '../ui/muscle-tag';
import {
  WorkoutSession,
  WorkoutExercise,
  WorkoutSet,
  UserExerciseMeta,
  MuscleGroup,
} from '../../types/workout';
import { ExerciseCombobox, SelectedExerciseItem } from './ExerciseCombobox';
import { formatDate, generateId } from '../../lib/utils';

interface EditWorkoutDrawerProps {
  workout: WorkoutSession | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userExercises: Record<string, UserExerciseMeta>;
  onSaveWorkout: (updated: WorkoutSession) => void;
  onCreateCustomExercise: (name: string, muscleGroup: MuscleGroup) => void;
}

export function EditWorkoutDrawer({
  workout,
  open,
  onOpenChange,
  userExercises,
  onSaveWorkout,
  onCreateCustomExercise,
}: EditWorkoutDrawerProps) {
  const [title, setTitle] = useState('');
  const [exercises, setExercises] = useState<WorkoutExercise[]>([]);
  const [comboboxOpen, setComboboxOpen] = useState(false);

  useEffect(() => {
    if (open && workout) {
      setTitle(workout.title);
      setExercises(
        workout.exercises.map((ex) => ({
          ...ex,
          sets: ex.sets.map((s) => ({ ...s })),
        }))
      );
    }
  }, [open, workout]);

  if (!workout) return null;

  const handleUpdateSet = (
    exerciseId: string,
    setId: string,
    patch: Partial<WorkoutSet>
  ) => {
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id === exerciseId
          ? {
              ...ex,
              sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
            }
          : ex
      )
    );
  };

  const handleAddSet = (exerciseId: string) => {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        const lastSet = ex.sets[ex.sets.length - 1];
        const newSet: WorkoutSet = {
          id: generateId(),
          weight: lastSet?.weight ?? 0,
          reps: lastSet?.reps ?? 8,
          completed: true,
          completedAt: workout.endedAt || Date.now(),
        };
        return { ...ex, sets: [...ex.sets, newSet] };
      })
    );
  };

  const handleDeleteSet = (exerciseId: string, setId: string) => {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exerciseId || ex.sets.length <= 1) return ex;
        return { ...ex, sets: ex.sets.filter((s) => s.id !== setId) };
      })
    );
  };

  const handleRemoveExercise = (exerciseId: string) => {
    setExercises((prev) => prev.filter((ex) => ex.id !== exerciseId));
  };

  const handleAddExercise = (selected: SelectedExerciseItem) => {
    const newExercise: WorkoutExercise = {
      id: generateId(),
      exerciseId: selected.id,
      name: selected.name,
      muscleGroup: selected.muscleGroup,
      restSeconds: workout.defaultRestSeconds || 90,
      sets: [
        {
          id: generateId(),
          weight: userExercises[selected.id]?.bestWeight || 0,
          reps: 8,
          completed: true,
          completedAt: workout.endedAt || Date.now(),
        },
      ],
    };
    setExercises((prev) => [...prev, newExercise]);
  };

  const handleSave = () => {
    const cleanedTitle = title.trim() || workout.title;
    const updated: WorkoutSession = {
      ...workout,
      title: cleanedTitle,
      exercises,
      updatedAt: Date.now(),
    };
    onSaveWorkout(updated);
    onOpenChange(false);
  };

  return (
    <>
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="max-h-[90dvh]">
          <DrawerHeader>
            <DrawerTitle>Modifica sessione</DrawerTitle>
            <DrawerDescription>
              {formatDate(workout.startedAt)} · Correggi pesi, ripetizioni o esercizi
            </DrawerDescription>
          </DrawerHeader>

          <DrawerBody className="space-y-4 overflow-y-auto">
            {/* Session Title */}
            <div className="space-y-1.5">
              <label
                htmlFor="edit-workout-title"
                className="text-xs font-medium text-muted-foreground"
              >
                Titolo sessione
              </label>
              <Input
                id="edit-workout-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Titolo sessione"
              />
            </div>

            {/* Exercises List */}
            <div className="space-y-3">
              {exercises.map((ex) => {
                const totalWarmups = ex.sets.filter((s) => s.isWarmup).length;
                let warmupIdx = 0;
                let workingIdx = 0;

                return (
                  <Card key={ex.id} elevation="default" className="p-3 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-foreground truncate">
                          {ex.name}
                        </span>
                        <MuscleTag muscleGroup={ex.muscleGroup} />
                      </div>
                      {exercises.length > 1 && (
                        <Button
                          type="button"
                          variant="subtle"
                          size="iconSm"
                          onClick={() => handleRemoveExercise(ex.id)}
                          aria-label={`Rimuovi ${ex.name}`}
                          className="text-muted-foreground hover:text-destructive shrink-0"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </Button>
                      )}
                    </div>

                    {/* Sets Table Header */}
                    <div className="flex items-center gap-1.5 px-1 pb-1 border-b border-border text-[11px] font-semibold text-muted-foreground select-none">
                      <div className="w-8 text-center">Serie</div>
                      <div className="flex-1 text-center">Kg</div>
                      <div className="flex-1 text-center">Rip.</div>
                      <div className="w-9 text-center">Fatto</div>
                      {ex.sets.length > 1 && <div className="w-8 shrink-0" />}
                    </div>

                    {/* Sets Rows */}
                    <div className="space-y-1.5">
                      {ex.sets.map((set) => {
                        const label = set.isWarmup
                          ? totalWarmups > 1
                            ? `R${++warmupIdx}`
                            : 'R'
                          : String(++workingIdx);

                        return (
                          <div
                            key={set.id}
                            className="flex items-center gap-1.5"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateSet(ex.id, set.id, {
                                  isWarmup: !set.isWarmup,
                                })
                              }
                              title="Alterna riscaldamento / serie allenante"
                              className={`w-8 h-9 rounded text-xs font-mono font-semibold flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                set.isWarmup
                                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                  : 'bg-accent text-muted-foreground'
                              }`}
                            >
                              {label}
                            </button>

                            <Input
                              type="number"
                              inputMode="decimal"
                              step="0.5"
                              min="0"
                              aria-label="Peso in kg"
                              value={set.weight === 0 ? '' : set.weight}
                              placeholder="0"
                              onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                handleUpdateSet(ex.id, set.id, {
                                  weight: Number.isNaN(val) ? 0 : Math.max(0, val),
                                });
                              }}
                              className="flex-1 h-9 text-center font-mono tabular-nums px-2"
                            />

                            <Input
                              type="number"
                              inputMode="numeric"
                              min="0"
                              aria-label="Ripetizioni"
                              value={set.reps === 0 ? '' : set.reps}
                              placeholder="0"
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10);
                                handleUpdateSet(ex.id, set.id, {
                                  reps: Number.isNaN(val) ? 0 : Math.max(0, val),
                                });
                              }}
                              className="flex-1 h-9 text-center font-mono tabular-nums px-2"
                            />

                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateSet(ex.id, set.id, {
                                  completed: !set.completed,
                                  completedAt: !set.completed
                                    ? workout.endedAt || Date.now()
                                    : undefined,
                                })
                              }
                              aria-label={
                                set.completed
                                  ? 'Segna come non completata'
                                  : 'Segna come completata'
                              }
                              className={`w-9 h-9 rounded flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                set.completed
                                  ? 'bg-success text-success-foreground'
                                  : 'bg-accent text-muted-foreground'
                              }`}
                            >
                              <Check className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
                            </button>

                            {ex.sets.length > 1 && (
                              <Button
                                type="button"
                                variant="subtle"
                                size="iconSm"
                                onClick={() => handleDeleteSet(ex.id, set.id)}
                                aria-label="Elimina serie"
                                className="w-8 h-9 text-muted-foreground hover:text-destructive shrink-0"
                              >
                                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                              </Button>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <Button
                      type="button"
                      variant="default"
                      size="sm"
                      onClick={() => handleAddSet(ex.id)}
                      className="w-full"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      <span>Aggiungi serie</span>
                    </Button>
                  </Card>
                );
              })}
            </div>

            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => setComboboxOpen(true)}
              className="w-full"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Aggiungi esercizio</span>
            </Button>
          </DrawerBody>

          <DrawerFooter>
            <Button
              type="button"
              variant="default"
              onClick={() => onOpenChange(false)}
              className="flex-1"
            >
              Annulla
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleSave}
              disabled={exercises.length === 0}
              className="flex-1"
            >
              Salva modifiche
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      <ExerciseCombobox
        open={comboboxOpen}
        onOpenChange={setComboboxOpen}
        userExercises={userExercises}
        onSelectExercise={handleAddExercise}
        onCreateCustomExercise={onCreateCustomExercise}
      />
    </>
  );
}
