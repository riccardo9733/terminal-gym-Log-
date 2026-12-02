import { useState, useEffect } from 'react';
import { Plus, Dumbbell, Clock, Layers, CheckCircle2, Check } from 'lucide-react';
import {
  WorkoutSession,
  WorkoutExercise,
  WorkoutSet,
  UserExerciseMeta,
  MuscleGroup,
  WorkoutRoutine,
  RoutineFinishAction,
} from '../../types/workout';
import { ExerciseCard } from './ExerciseCard';
import { RestTimer } from './RestTimer';
import { ExerciseCombobox } from './ExerciseCombobox';
import { ExerciseHistoryDrawer } from './ExerciseHistoryDrawer';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Checkbox } from '../ui/checkbox';
import { Alert } from '../ui/alert';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerBody,
  DrawerFooter,
} from '../ui/drawer';
import { generateId, formatDuration } from '../../lib/utils';
import { useRestTimer } from '../../hooks/useRestTimer';
import { getExerciseHistory, ExerciseHistorySummary } from '../../services/exerciseHistoryService';
import { isRoutineModified } from '../../services/routineService';
import { formatTonnage } from '../../lib/asciiStats';

interface ActiveWorkoutProps {
  session: WorkoutSession;
  activeRoutine?: WorkoutRoutine | null;
  userExercises: Record<string, UserExerciseMeta>;
  history?: WorkoutSession[];
  onUpdateSession: (updated: WorkoutSession) => void;
  onFinishSession: (session: WorkoutSession, routineAction?: RoutineFinishAction) => void;
  onCancelSession: () => void;
  onCreateCustomExercise: (name: string, muscleGroup: MuscleGroup) => void;
  onSaveAsRoutine?: (session: WorkoutSession) => void;
  restTimer?: ReturnType<typeof useRestTimer>;
  onRegisterFinishTrigger?: (fn: () => void) => void;
}

export function ActiveWorkout({
  session,
  activeRoutine,
  userExercises,
  history,
  onUpdateSession,
  onFinishSession,
  onCancelSession,
  onCreateCustomExercise,
  restTimer: propRestTimer,
  onRegisterFinishTrigger,
}: ActiveWorkoutProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [comboboxOpen, setComboboxOpen] = useState(false);
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [updateRoutineCheck, setUpdateRoutineCheck] = useState(false);
  const [saveAsNewRoutineCheck, setSaveAsNewRoutineCheck] = useState(false);

  const isRoutineSession = Boolean(session.routineId && activeRoutine);
  const hasRoutineModifications =
    isRoutineSession && activeRoutine ? isRoutineModified(activeRoutine, session) : false;

  useEffect(() => {
    if (showFinishConfirm) {
      setUpdateRoutineCheck(false);
      setSaveAsNewRoutineCheck(false);
    }
  }, [showFinishConfirm]);

  useEffect(() => {
    if (onRegisterFinishTrigger) {
      onRegisterFinishTrigger(() => setShowFinishConfirm(true));
    }
  }, [onRegisterFinishTrigger]);

  const [historySummary, setHistorySummary] = useState<ExerciseHistorySummary | null>(null);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);

  const localRestTimer = useRestTimer(session.defaultRestSeconds || 90);
  const restTimer = propRestTimer || localRestTimer;

  useEffect(() => {
    const updateElapsed = () => {
      const diff = Math.max(0, Math.floor((Date.now() - session.startedAt) / 1000));
      setElapsedSeconds(diff);
    };

    updateElapsed();
    const interval = setInterval(updateElapsed, 1000);
    return () => clearInterval(interval);
  }, [session.startedAt]);

  const handleSetCompleted = (exercise: WorkoutExercise, _set: WorkoutSet) => {
    const targetRest = exercise.restSeconds ?? session.defaultRestSeconds ?? 90;
    restTimer.startTimer(targetRest);
  };

  const handleOpenExerciseHistory = (ex: WorkoutExercise) => {
    const summary = getExerciseHistory(ex.exerciseId, history || [], ex.name, ex.muscleGroup);
    setHistorySummary(summary);
    setHistoryDrawerOpen(true);
  };

  const handleAddExercise = (selected: {
    id: string;
    name: string;
    muscleGroup: MuscleGroup;
    isCustom: boolean;
  }) => {
    const prevHistory = getExerciseHistory(selected.id, history || [], selected.name, selected.muscleGroup);
    const lastSets = prevHistory.lastPerformanceSets;
    const initialWeight =
      lastSets.length > 0 && lastSets[0].weight > 0
        ? lastSets[0].weight
        : userExercises[selected.id]?.bestWeight || 0;
    const initialReps =
      lastSets.length > 0 && lastSets[0].reps > 0 ? lastSets[0].reps : 8;

    const newExercise: WorkoutExercise = {
      id: generateId(),
      exerciseId: selected.id,
      name: selected.name,
      muscleGroup: selected.muscleGroup,
      restSeconds: session.defaultRestSeconds || 90,
      sets: [
        {
          id: generateId(),
          weight: initialWeight,
          reps: initialReps,
          completed: false,
        },
      ],
    };

    onUpdateSession({
      ...session,
      exercises: [...session.exercises, newExercise],
    });
  };

  const handleUpdateExercise = (exIndex: number, patch: Partial<WorkoutExercise>) => {
    const updatedExercises = [...session.exercises];
    updatedExercises[exIndex] = { ...updatedExercises[exIndex], ...patch };
    onUpdateSession({
      ...session,
      exercises: updatedExercises,
    });
  };

  const handleRemoveExercise = (exIndex: number) => {
    const updated = session.exercises.filter((_, idx) => idx !== exIndex);
    onUpdateSession({
      ...session,
      exercises: updated,
    });
  };

  const handleMoveExercise = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= session.exercises.length) return;
    const items = [...session.exercises];
    const [moved] = items.splice(fromIndex, 1);
    items.splice(toIndex, 0, moved);
    onUpdateSession({
      ...session,
      exercises: items,
    });
  };

  const totalSets = session.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
  const completedSets = session.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
    0
  );
  const totalVolumeKg = session.exercises.reduce((acc, ex) => {
    return (
      acc +
      ex.sets
        .filter((s) => s.completed)
        .reduce((sAcc, s) => sAcc + s.weight * s.reps, 0)
    );
  }, 0);

  const progressPercent = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;
  const cleanTitle = session.title.replace(/_\d{4}-\d{2}-\d{2}$/, '');

  return (
    <div className="flex-1 flex flex-col space-y-4 px-4 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] font-sans">
      {/* Page Title & Live Telemetry Well */}
      <div className="space-y-3">
        <h1 className="text-2xl leading-7 font-semibold text-foreground truncate" title={session.title}>
          {cleanTitle}
        </h1>

        <Card elevation="sunken" className="p-3 space-y-2">
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="font-mono font-medium text-foreground tabular-nums">
                {formatDuration(elapsedSeconds)}
              </span>
            </div>

            <div className="flex items-center justify-center gap-1.5 text-muted-foreground">
              <Layers className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="font-mono font-medium text-foreground tabular-nums">
                {formatTonnage(totalVolumeKg)}
              </span>
            </div>

            <div className="flex items-center justify-end gap-1.5 text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="font-mono font-medium text-foreground tabular-nums">
                {completedSets}/{totalSets} serie
              </span>
            </div>
          </div>

          {/* Progress track */}
          <div className="h-1.5 w-full rounded-full bg-accent-pressed overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-200 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </Card>
      </div>

      {/* Exercises List */}
      <div className="space-y-3">
        {session.exercises.map((exercise, idx) => {
          const prevHistory = getExerciseHistory(
            exercise.exerciseId,
            history || [],
            exercise.name,
            exercise.muscleGroup
          );
          return (
            <ExerciseCard
              key={exercise.id}
              exerciseIndex={idx}
              totalExercises={session.exercises.length}
              exercise={exercise}
              bestWeight={userExercises[exercise.exerciseId]?.bestWeight}
              lastPerformanceSets={prevHistory.lastPerformanceSets}
              onOpenHistory={() => handleOpenExerciseHistory(exercise)}
              onUpdateExercise={(patch) => handleUpdateExercise(idx, patch)}
              onRemoveExercise={() => handleRemoveExercise(idx)}
              onMoveUp={() => handleMoveExercise(idx, idx - 1)}
              onMoveDown={() => handleMoveExercise(idx, idx + 1)}
              onSetCompleted={handleSetCompleted}
            />
          );
        })}

        {session.exercises.length === 0 && (
          <Card elevation="sunken" className="p-8 text-center space-y-3">
            <Dumbbell className="mx-auto h-6 w-6 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-foreground">
                Nessun esercizio aggiunto
              </h3>
              <p className="text-sm text-muted-foreground">
                Aggiungi il primo esercizio per iniziare a registrare le serie.
              </p>
            </div>
            <Button variant="primary" onClick={() => setComboboxOpen(true)}>
              <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Aggiungi esercizio</span>
            </Button>
          </Card>
        )}
      </div>

      {/* Add Exercise & Finish Session Actions */}
      <div className="space-y-2">
        {session.exercises.length > 0 && (
          <Button
            variant="default"
            size="lg"
            onClick={() => setComboboxOpen(true)}
            className="w-full"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Aggiungi esercizio</span>
          </Button>
        )}

        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={() => setShowFinishConfirm(true)}
          className="w-full"
        >
          <Check className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Concludi</span>
        </Button>
      </div>

      {/* Cancel Session */}
      <div className="pt-1 text-center">
        <Button
          type="button"
          variant="subtle"
          size="sm"
          onClick={() => setShowCancelConfirm(true)}
        >
          Annulla sessione
        </Button>
      </div>

      {/* Sticky Rest Timer */}
      {restTimer.isActive && (
        <div
          className="fixed left-0 right-0 z-30"
          style={{ bottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          <div className="mx-auto max-w-md">
            <RestTimer
              remainingSeconds={restTimer.remainingSeconds}
              totalSeconds={restTimer.totalSeconds}
              isRunning={restTimer.isRunning}
              isActive={restTimer.isActive}
              onStart={restTimer.startTimer}
              onPause={restTimer.pauseTimer}
              onResume={restTimer.resumeTimer}
              onReset={restTimer.resetTimer}
              onAddSeconds={restTimer.addSeconds}
            />
          </div>
        </div>
      )}

      {/* Exercise Picker Combobox */}
      <ExerciseCombobox
        open={comboboxOpen}
        onOpenChange={setComboboxOpen}
        userExercises={userExercises}
        onSelectExercise={handleAddExercise}
        onCreateCustomExercise={(name, muscleGroup) => {
          onCreateCustomExercise(name, muscleGroup);
          handleAddExercise({
            id: generateId(),
            name,
            muscleGroup,
            isCustom: true,
          });
        }}
      />

      {/* Finish Confirmation Drawer */}
      <Drawer open={showFinishConfirm} onOpenChange={setShowFinishConfirm}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Concludere la sessione?</DrawerTitle>
            <DrawerDescription>
              {completedSets} serie completate su {session.exercises.length} esercizi ({totalVolumeKg.toLocaleString()} kg in {formatDuration(elapsedSeconds)}).
            </DrawerDescription>
          </DrawerHeader>

          <DrawerBody className="space-y-3">
            {isRoutineSession && activeRoutine ? (
              hasRoutineModifications ? (
                <div className="space-y-3">
                  <Card className="p-3">
                    <Checkbox
                      id="update-routine-check"
                      checked={updateRoutineCheck}
                      onCheckedChange={(checked) => {
                        setUpdateRoutineCheck(checked);
                        if (checked) setSaveAsNewRoutineCheck(false);
                      }}
                      label="Aggiorna la scheda esistente"
                      description={`La scheda "${activeRoutine.title}" è stata modificata. Aggiornala con gli esercizi e le serie di questa sessione.`}
                    />
                  </Card>

                  {!updateRoutineCheck && (
                    <Checkbox
                      id="save-new-routine-check"
                      checked={saveAsNewRoutineCheck}
                      onCheckedChange={setSaveAsNewRoutineCheck}
                      label="Oppure salva come nuova scheda separata"
                    />
                  )}
                </div>
              ) : (
                <Alert variant="info">
                  La scheda <strong>{activeRoutine.title}</strong> non è stata modificata.
                </Alert>
              )
            ) : (
              <Card className="p-3">
                <Checkbox
                  id="save-free-as-routine"
                  checked={saveAsNewRoutineCheck}
                  onCheckedChange={setSaveAsNewRoutineCheck}
                  label="Salva come nuova scheda"
                  description={`Crea la scheda "${cleanTitle}" per riutilizzarla nei prossimi allenamenti.`}
                />
              </Card>
            )}
          </DrawerBody>

          <DrawerFooter>
            <Button variant="default" onClick={() => setShowFinishConfirm(false)}>
              Annulla
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setShowFinishConfirm(false);
                const routineAction: RoutineFinishAction | undefined =
                  isRoutineSession && hasRoutineModifications && updateRoutineCheck
                    ? 'update'
                    : saveAsNewRoutineCheck
                    ? 'create'
                    : undefined;

                onFinishSession(
                  {
                    ...session,
                    status: 'completed',
                    endedAt: Date.now(),
                  },
                  routineAction
                );
              }}
            >
              Conferma e salva
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      {/* Cancel Confirmation Drawer */}
      <Drawer open={showCancelConfirm} onOpenChange={setShowCancelConfirm}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Annullare la sessione attiva?</DrawerTitle>
            <DrawerDescription>
              Tutte le serie registrate in questa sessione andranno perse in modo irreversibile.
            </DrawerDescription>
          </DrawerHeader>
          <DrawerFooter>
            <Button variant="default" onClick={() => setShowCancelConfirm(false)}>
              Continua sessione
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setShowCancelConfirm(false);
                onCancelSession();
              }}
            >
              Elimina sessione
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      {/* Exercise History Drawer */}
      <ExerciseHistoryDrawer
        open={historyDrawerOpen}
        onOpenChange={setHistoryDrawerOpen}
        historySummary={historySummary}
      />
    </div>
  );
}
