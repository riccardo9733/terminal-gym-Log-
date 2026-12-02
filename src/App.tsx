import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Play, RotateCcw, Plus, ChevronRight } from 'lucide-react';
import { MobileAppShell } from './components/layout/MobileAppShell';
import { TopStatusBar } from './components/layout/TopStatusBar';
import { BottomDock, NavTab } from './components/layout/BottomDock';
import { ActiveWorkout } from './components/workout/ActiveWorkout';
import { HistoryView } from './components/workout/HistoryView';
import { RoutinesView } from './components/workout/RoutinesView';
import { StartWorkoutDrawer } from './components/workout/StartWorkoutDrawer';
import { AuthModal } from './components/workout/AuthModal';
import { AuthScreen } from './components/workout/AuthScreen';
import { RoutineEditorModal } from './components/workout/RoutineEditorModal';
import { Button } from './components/ui/button';
import { Card } from './components/ui/card';
import { Count, Lozenge } from './components/ui/badge';
import { useAuth } from './hooks/useAuth';
import { useWakeLock } from './hooks/useWakeLock';
import { useNetworkSync } from './hooks/useNetworkSync';
import { useRestTimer } from './hooks/useRestTimer';
import { workoutService } from './services/workoutService';
import { exerciseService } from './services/exerciseService';
import { routineService } from './services/routineService';
import { getExerciseHistory } from './services/exerciseHistoryService';
import { getWeeklyTelemetry } from './services/statsService';
import { MUSCLE_GROUPS_IT } from './data/default-exercises';
import {
  WorkoutSession,
  WorkoutRoutine,
  UserExerciseMeta,
  MuscleGroup,
  RoutineFinishAction,
} from './types/workout';
import { generateId, formatDate, formatDuration } from './lib/utils';

export function App() {
  const {
    user,
    loading: authLoading,
    isFirebaseConfigured,
    logout,
  } = useAuth();

  const [currentTab, setCurrentTab] = useState<NavTab>('workout');
  const [activeSession, setActiveSession] = useState<WorkoutSession | null>(null);
  const [userExercises, setUserExercises] = useState<Record<string, UserExerciseMeta>>({});
  const [routines, setRoutines] = useState<WorkoutRoutine[]>([]);
  const [history, setHistory] = useState<WorkoutSession[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [routineEditorOpen, setRoutineEditorOpen] = useState(false);
  const [routineToEdit, setRoutineToEdit] = useState<WorkoutRoutine | null>(null);
  const [startWorkoutDrawerOpen, setStartWorkoutDrawerOpen] = useState(false);
  const [pendingWritesCount, setPendingWritesCount] = useState(0);

  // Keep screen awake during active workout
  useNetworkSync(pendingWritesCount, Boolean(user));
  useWakeLock(Boolean(activeSession));

  // Ref to trigger workout finish drawer from TopStatusBar
  const finishWorkoutTriggerRef = useRef<(() => void) | null>(null);

  // Active session live telemetry & shared rest timer
  const restTimer = useRestTimer(activeSession?.defaultRestSeconds || 90);
  const [sessionElapsedSeconds, setSessionElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!activeSession) {
      setSessionElapsedSeconds(0);
      return;
    }
    const updateElapsed = () => {
      setSessionElapsedSeconds(Math.max(0, Math.floor((Date.now() - activeSession.startedAt) / 1000)));
    };
    updateElapsed();
    const interval = setInterval(updateElapsed, 1000);
    return () => clearInterval(interval);
  }, [activeSession?.startedAt, Boolean(activeSession)]);

  const userId = user?.uid || 'demo-user';

  // Load user exercises dictionary
  const loadUserExercises = useCallback(async () => {
    try {
      const data = await exerciseService.getUserExercises(userId);
      setUserExercises(data);
    } catch (e) {
      console.warn('Could not load user exercises:', e);
    }
  }, [userId]);

  // Load routines
  const loadRoutines = useCallback(async () => {
    try {
      const list = await routineService.getRoutines(userId);
      setRoutines(list);
    } catch (e) {
      console.warn('Could not load routines:', e);
    }
  }, [userId]);

  // Load history and reconcile cached exercise PRs
  const loadHistory = useCallback(async () => {
    try {
      const list = await workoutService.getWorkoutHistory(userId);
      setHistory(list);
      const reconciled = await exerciseService.reconcileBestWeights(userId, list);
      setUserExercises(reconciled);
    } catch (e) {
      console.warn('Could not load history:', e);
    }
  }, [userId]);

  // Active workout subscription
  useEffect(() => {
    loadUserExercises().then(() => loadHistory());
    loadRoutines();

    const unsubscribe = workoutService.subscribeToActiveWorkout(
      userId,
      (session, _fromCache, hasPending) => {
        setActiveSession(session);
        setPendingWritesCount(hasPending ? 1 : 0);
      }
    );

    return () => unsubscribe();
  }, [userId, loadUserExercises, loadRoutines, loadHistory]);

  // Start new empty session
  const handleStartEmptyWorkout = () => {
    const newSession: WorkoutSession = {
      id: generateId(),
      title: 'Sessione libera',
      status: 'active',
      startedAt: Date.now(),
      exercises: [],
      updatedAt: Date.now(),
      defaultRestSeconds: 90,
    };

    setActiveSession(newSession);
    workoutService.saveWorkout(userId, newSession);
    setCurrentTab('workout');
  };

  // Start session from a routine (scheda)
  const handleStartFromRoutine = (routine: WorkoutRoutine) => {
    const lastSetsMap: Record<string, Array<{ weight: number; reps: number; isWarmup?: boolean }>> = {};
    routine.exercises.forEach((re) => {
      const exHistory = getExerciseHistory(re.exerciseId, history, re.name, re.muscleGroup);
      if (exHistory.lastPerformanceSets.length > 0) {
        lastSetsMap[re.exerciseId] = exHistory.lastPerformanceSets;
      }
    });

    const session = routineService.createSessionFromRoutine(routine, lastSetsMap);
    setActiveSession(session);
    workoutService.saveWorkout(userId, session);

    // Update routine lastPerformedAt
    const updatedRoutine: WorkoutRoutine = {
      ...routine,
      lastPerformedAt: Date.now(),
      updatedAt: Date.now(),
    };
    routineService.saveRoutine(userId, updatedRoutine).then(() => {
      setRoutines((prev) => prev.map((r) => (r.id === routine.id ? updatedRoutine : r)));
    });

    setCurrentTab('workout');
  };

  // Save or update a routine
  const handleSaveRoutine = async (routine: WorkoutRoutine) => {
    await routineService.saveRoutine(userId, routine);
    await loadRoutines();
  };

  // Delete a routine
  const handleDeleteRoutine = async (routineId: string) => {
    await routineService.deleteRoutine(userId, routineId);
    setRoutines((prev) => prev.filter((r) => r.id !== routineId));
  };

  // Save active session as a reusable routine on the fly
  const handleSaveSessionAsRoutine = async (session: WorkoutSession) => {
    const created = await routineService.createRoutineFromSession(userId, session);
    await loadRoutines();
    alert(`Routine "${created.title}" saved! Find it in the ROUTINES tab.`);
  };

  // Update active workout
  const handleUpdateSession = (updated: WorkoutSession) => {
    setActiveSession(updated);
    workoutService.saveWorkout(userId, updated);
  };

  // Finish active session
  const handleFinishSession = async (
    finished: WorkoutSession,
    routineAction?: RoutineFinishAction | boolean
  ) => {
    // 1. Optimistically close active session and navigate immediately (0ms UI lag)
    setActiveSession(null);
    setCurrentTab('history');
    setHistory((prev) => [finished, ...prev.filter((w) => w.id !== finished.id)]);

    try {
      await workoutService.saveWorkout(userId, finished);
      await exerciseService.recordSessionUsage(userId, finished);
    } catch (err) {
      console.error('Failed to save workout session:', err);
    }

    if (routineAction === 'update' && finished.routineId) {
      try {
        const updated = await routineService.updateRoutineFromSession(userId, finished.routineId, finished);
        if (updated) {
          setRoutines((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
        }
        await loadRoutines();
      } catch (err) {
        console.error('Failed to update routine from session:', err);
      }
    } else if (routineAction === 'create' || routineAction === true) {
      try {
        await routineService.createRoutineFromSession(userId, finished);
        await loadRoutines();
      } catch (err) {
        console.error('Failed to create routine from session:', err);
      }
    }

    try {
      await loadHistory();
    } catch (err) {
      console.warn('Failed to refresh history or exercises:', err);
    }
  };

  // Cancel/discard active session
  const handleCancelSession = async () => {
    const sessionToCancel = activeSession;
    setActiveSession(null);
    if (sessionToCancel) {
      try {
        await workoutService.deleteWorkout(userId, sessionToCancel.id);
      } catch (err) {
        console.error('Failed to delete workout session:', err);
      }
    }
  };

  // Create custom exercise
  const handleCreateCustomExercise = async (name: string, muscleGroup: MuscleGroup) => {
    try {
      const created = await exerciseService.createCustomExercise(userId, name, muscleGroup);
      setUserExercises((prev) => ({
        ...prev,
        [created.id]: created,
      }));
    } catch (err) {
      console.warn('Failed to create custom exercise:', err);
    }
  };

  // Update a completed history workout and reconcile PRs
  const handleUpdateHistoryWorkout = async (updated: WorkoutSession) => {
    const nextHistory = history.map((w) => (w.id === updated.id ? updated : w));
    setHistory(nextHistory);
    try {
      await workoutService.saveWorkout(userId, updated);
      const reconciled = await exerciseService.reconcileBestWeights(userId, nextHistory);
      setUserExercises(reconciled);
    } catch (err) {
      console.error('Failed to update history workout:', err);
    }
  };

  // Delete history item and reconcile PRs
  const handleDeleteWorkout = async (workoutId: string) => {
    await workoutService.deleteWorkout(userId, workoutId);
    const nextHistory = history.filter((w) => w.id !== workoutId);
    setHistory(nextHistory);
    try {
      const reconciled = await exerciseService.reconcileBestWeights(userId, nextHistory);
      setUserExercises(reconciled);
    } catch (err) {
      console.warn('Failed to reconcile PRs after workout deletion:', err);
    }
  };

  // Reuse past workout as template
  const handleStartFromHistoryTemplate = (template: WorkoutSession) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const newSession: WorkoutSession = {
      id: generateId(),
      title: `${template.title.replace(/_\d{4}-\d{2}-\d{2}/, '')}_${todayStr}`,
      status: 'active',
      startedAt: Date.now(),
      defaultRestSeconds: template.defaultRestSeconds || 90,
      exercises: template.exercises.map((ex) => ({
        id: generateId(),
        exerciseId: ex.exerciseId,
        name: ex.name,
        muscleGroup: ex.muscleGroup,
        restSeconds: ex.restSeconds ?? template.defaultRestSeconds ?? 90,
        sets: ex.sets.map((s) => ({
          id: generateId(),
          weight: s.weight,
          reps: s.reps,
          completed: false,
        })),
      })),
      updatedAt: Date.now(),
    };

    setActiveSession(newSession);
    workoutService.saveWorkout(userId, newSession);
    setCurrentTab('workout');
  };

  const weeklyTelemetry = useMemo(() => getWeeklyTelemetry(history), [history]);

  // Latest completed session & Pre-workout quick metrics
  const lastSession = history.length > 0 ? history[0] : null;
  const daysSinceLastWorkout = lastSession
    ? Math.max(0, Math.floor((Date.now() - lastSession.startedAt) / (1000 * 60 * 60 * 24)))
    : null;
  const lastSessionDurationSec = lastSession?.endedAt
    ? Math.max(0, Math.floor((lastSession.endedAt - lastSession.startedAt) / 1000))
    : 0;
  const lastSessionSetsCount = lastSession?.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
    0
  ) || 0;
  const lastSessionVolume = lastSession?.exercises.reduce((acc, ex) => {
    return (
      acc +
      ex.sets
        .filter((s) => s.completed)
        .reduce((sAcc, s) => sAcc + s.weight * s.reps, 0)
    );
  }, 0) || 0;

  if (authLoading) {
    return (
      <div className="min-h-[100dvh] max-w-md mx-auto flex flex-col px-4 pt-16 pb-24 space-y-4 bg-background">
        <div className="h-7 w-40 rounded-md bg-accent animate-pulse" />
        <div className="h-24 w-full rounded-xl bg-accent animate-pulse" />
        <div className="h-48 w-full rounded-lg bg-accent animate-pulse" />
        <div className="h-36 w-full rounded-lg bg-accent animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <MobileAppShell>
      {/* Top Status Bar */}
      <TopStatusBar />

      {/* Main View Router */}
      <main className="flex-1 flex flex-col">
        {/* 1. SESSION TAB */}
        {currentTab === 'workout' && (
          <>
            {activeSession ? (
              <ActiveWorkout
                session={activeSession}
                activeRoutine={
                  activeSession.routineId
                    ? routines.find((r) => r.id === activeSession.routineId) || null
                    : null
                }
                userExercises={userExercises}
                history={history}
                onUpdateSession={handleUpdateSession}
                onFinishSession={handleFinishSession}
                onCancelSession={handleCancelSession}
                onCreateCustomExercise={handleCreateCustomExercise}
                onSaveAsRoutine={handleSaveSessionAsRoutine}
                restTimer={restTimer}
                onRegisterFinishTrigger={(fn) => {
                  finishWorkoutTriggerRef.current = fn;
                }}
              />
            ) : (
              /* Idle Workout Launcher Screen */
              <div className="flex-1 flex flex-col space-y-4 px-4 pt-4 pb-24 font-sans">
                {/* Page Header */}
                <div className="flex items-center justify-between gap-2">
                  <h1 className="text-2xl leading-7 font-semibold text-foreground">
                    Allenamento
                  </h1>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleStartEmptyWorkout}
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Sessione libera</span>
                  </Button>
                </div>

                {/* 1. Pre-workout Summary Well */}
                <Card elevation="sunken" className="p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <div className="text-xs text-muted-foreground">
                        Ultimo allenamento
                      </div>
                      <div className="text-lg font-semibold font-mono text-foreground tabular-nums">
                        {daysSinceLastWorkout === null
                          ? 'Nessuno'
                          : daysSinceLastWorkout === 0
                          ? 'Oggi'
                          : daysSinceLastWorkout === 1
                          ? 'Ieri'
                          : `${daysSinceLastWorkout} giorni fa`}
                      </div>
                      <div className="text-xs text-subtlest truncate">
                        {lastSession
                          ? formatDate(lastSession.startedAt).split(' ')[0]
                          : 'Nessuna sessione registrata'}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1 text-xs text-muted-foreground">
                        <span>Costanza</span>
                        {weeklyTelemetry.currentWeekWorkouts > 0 && (
                          <Lozenge variant="info">
                            {weeklyTelemetry.currentWeekWorkouts} sett.
                          </Lozenge>
                        )}
                      </div>
                      <div className="text-lg font-semibold font-mono text-foreground tabular-nums">
                        {weeklyTelemetry.activeStreakWeeks > 0
                          ? `${weeklyTelemetry.activeStreakWeeks} sett.`
                          : '0 sett.'}
                      </div>
                      <div className="text-xs text-subtlest">
                        {weeklyTelemetry.currentWeekWorkouts} sessioni questa settimana
                      </div>
                    </div>
                  </div>
                </Card>

                {/* 2. Your Routines (1-Tap Direct Launch) */}
                <Card elevation="default" className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base leading-5 font-semibold text-foreground">
                        Le tue schede
                      </h2>
                      <Count>{routines.length}</Count>
                    </div>

                    <Button
                      type="button"
                      variant="subtle"
                      size="compact"
                      onClick={() => setCurrentTab('routines')}
                    >
                      <span>Vedi tutte</span>
                      <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </Button>
                  </div>

                  {routines.length > 0 ? (
                    <div className="divide-y divide-border">
                      {routines.map((routine) => (
                        <button
                          key={routine.id}
                          type="button"
                          onClick={() => handleStartFromRoutine(routine)}
                          className="w-full flex items-center justify-between gap-3 py-2.5 px-1 text-left hover:bg-accent rounded-md transition-colors cursor-pointer group"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium text-foreground group-hover:text-primary truncate">
                              {routine.title}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {routine.exercises.length} esercizi
                            </div>
                          </div>

                          <span className="inline-flex items-center gap-1 text-xs font-medium text-primary shrink-0">
                            <Play className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                            <span>Avvia</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="py-4 text-center space-y-2">
                      <p className="text-sm text-muted-foreground">
                        Nessuna scheda salvata finora.
                      </p>
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={() => {
                          setRoutineToEdit(null);
                          setRoutineEditorOpen(true);
                        }}
                      >
                        <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        <span>Crea la prima scheda</span>
                      </Button>
                    </div>
                  )}
                </Card>

                {/* 3. Last Session Performed */}
                {lastSession ? (
                  <Card elevation="default" className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base leading-5 font-semibold text-foreground">
                        Ultima sessione
                      </h2>
                      <Button
                        variant="default"
                        size="compact"
                        onClick={() => handleStartFromHistoryTemplate(lastSession)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        <span>Ripeti</span>
                      </Button>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-foreground truncate">
                          {lastSession.title.replace(/_\d{4}-\d{2}-\d{2}$/, '')} ·{' '}
                          {formatDate(lastSession.startedAt).split(' ')[0]}
                        </span>
                        <span className="text-muted-foreground font-mono tabular-nums shrink-0">
                          {lastSessionSetsCount} serie · {lastSessionVolume.toLocaleString()} kg
                          {lastSessionDurationSec > 0 && ` · ${formatDuration(lastSessionDurationSec)}`}
                        </span>
                      </div>

                      <div className="space-y-1 pt-2 border-t border-border text-xs text-muted-foreground">
                        {lastSession.exercises.slice(0, 3).map((ex, idx) => {
                          const muscleName =
                            MUSCLE_GROUPS_IT[ex.muscleGroup as MuscleGroup] || ex.muscleGroup;
                          return (
                            <div key={ex.exerciseId + idx} className="truncate">
                              <span className="text-foreground font-medium">{ex.name}</span>{' '}
                              <span className="text-subtlest">({muscleName})</span>
                            </div>
                          );
                        })}
                        {lastSession.exercises.length > 3 && (
                          <div className="text-subtlest">
                            +{lastSession.exercises.length - 3} altri esercizi
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                ) : (
                  <Card elevation="sunken" className="p-6 text-center space-y-1">
                    <h3 className="text-base font-semibold text-foreground">
                      Nessuna sessione precedente
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Lo storico dei tuoi allenamenti e i progressi appariranno qui.
                    </p>
                  </Card>
                )}
              </div>
            )}
          </>
        )}

        {/* 2. HISTORY / LOGS TAB */}
        {currentTab === 'history' && (
          <HistoryView
            history={history}
            userExercises={userExercises}
            onStartFromTemplate={handleStartFromHistoryTemplate}
            onUpdateWorkout={handleUpdateHistoryWorkout}
            onDeleteWorkout={handleDeleteWorkout}
            onCreateCustomExercise={handleCreateCustomExercise}
          />
        )}

        {/* 3. ROUTINES / SCHEDE TAB */}
        {currentTab === 'routines' && (
          <RoutinesView
            routines={routines}
            history={history}
            onStartRoutine={handleStartFromRoutine}
            onEditRoutine={(routine) => {
              setRoutineToEdit(routine);
              setRoutineEditorOpen(true);
            }}
            onDeleteRoutine={handleDeleteRoutine}
            onSaveRoutine={handleSaveRoutine}
            onCreateNewRoutine={() => {
              setRoutineToEdit(null);
              setRoutineEditorOpen(true);
            }}
          />
        )}
      </main>

      {/* Bottom Dock Navigation (hidden during active workout view) */}
      {!(activeSession && currentTab === 'workout') && (
        <BottomDock
          currentTab={currentTab}
          onTabChange={setCurrentTab}
          hasActiveWorkout={Boolean(activeSession)}
          elapsedSeconds={sessionElapsedSeconds}
          activeRestSeconds={restTimer.isActive ? restTimer.remainingSeconds : undefined}
        />
      )}

      {/* Start Workout Bottom Drawer */}
      <StartWorkoutDrawer
        open={startWorkoutDrawerOpen}
        onOpenChange={setStartWorkoutDrawerOpen}
        routines={routines}
        onStartEmpty={handleStartEmptyWorkout}
        onStartRoutine={handleStartFromRoutine}
        onCreateRoutine={() => {
          setRoutineToEdit(null);
          setRoutineEditorOpen(true);
        }}
      />

      {/* Routine Editor / Creator Bottom Drawer */}
      <RoutineEditorModal
        open={routineEditorOpen}
        onOpenChange={setRoutineEditorOpen}
        routineToEdit={routineToEdit}
        userExercises={userExercises}
        onSaveRoutine={handleSaveRoutine}
        onCreateCustomExercise={handleCreateCustomExercise}
      />

      {/* Auth & Settings Bottom Drawer */}
      <AuthModal
        open={authModalOpen}
        onOpenChange={setAuthModalOpen}
        user={user}
        isFirebaseConfigured={isFirebaseConfigured}
        onLogout={logout}
      />
    </MobileAppShell>
  );
}
