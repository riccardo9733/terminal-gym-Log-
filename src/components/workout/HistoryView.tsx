import { useState, useMemo } from 'react';
import {
  ChevronRight,
  ChevronDown,
  Search,
  BarChart2,
  Clock,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { WorkoutSession, MuscleGroup } from '../../types/workout';
import { Button } from '../ui/button';
import { Lozenge, Count } from '../ui/badge';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
} from '../ui/drawer';
import { formatDate, formatDuration } from '../../lib/utils';
import { ExerciseHistoryDrawer } from './ExerciseHistoryDrawer';
import { getExerciseHistory, ExerciseHistorySummary } from '../../services/exerciseHistoryService';
import {
  getWeeklyTelemetry,
  getSessionComparison,
  getActivityHeatmap,
} from '../../services/statsService';
import { formatDelta, formatTonnage } from '../../lib/asciiStats';
import { MUSCLE_GROUPS_IT } from '../../data/default-exercises';
import { MuscleDistributionChart } from './MuscleDistributionChart';

interface HistoryViewProps {
  history: WorkoutSession[];
  onStartFromTemplate: (workout: WorkoutSession) => void;
  onDeleteWorkout: (workoutId: string) => void;
}

const DAY_LABELS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];

export function HistoryView({
  history,
  onStartFromTemplate,
  onDeleteWorkout,
}: HistoryViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedExerciseSummary, setSelectedExerciseSummary] = useState<ExerciseHistorySummary | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WorkoutSession | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showTelemetry, setShowTelemetry] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('terminal_gym_show_telemetry');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  const toggleTelemetry = () => {
    setShowTelemetry((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('terminal_gym_show_telemetry', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const weeklyTelemetry = useMemo(() => getWeeklyTelemetry(history), [history]);
  const activityHeatmap = useMemo(() => getActivityHeatmap(history, 10), [history]);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q || history.length < 4) return history;
    return history.filter(
      (w) =>
        w.title.toLowerCase().includes(q) ||
        w.exercises.some(
          (e) =>
            e.name.toLowerCase().includes(q) ||
            (MUSCLE_GROUPS_IT[e.muscleGroup] || e.muscleGroup).toLowerCase().includes(q)
        )
    );
  }, [history, searchQuery]);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const handleOpenExerciseHistory = (exerciseId: string, name: string, muscle: MuscleGroup) => {
    const summary = getExerciseHistory(exerciseId, history, name, muscle);
    setSelectedExerciseSummary(summary);
    setDrawerOpen(true);
  };

  return (
    <div className="flex-1 flex flex-col space-y-4 px-4 pt-4 pb-24 font-sans">
      {/* Page Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl leading-7 font-semibold text-foreground">Storico</h1>
          <Count>{history.length}</Count>
        </div>

        {history.length > 0 && (
          <Button
            variant="subtle"
            size="sm"
            onClick={toggleTelemetry}
            aria-pressed={showTelemetry}
          >
            <BarChart2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{showTelemetry ? 'Nascondi statistiche' : 'Statistiche'}</span>
          </Button>
        )}
      </div>

      {/* Telemetry & Stats Sunken Well */}
      {history.length > 0 && showTelemetry && (
        <Card elevation="sunken" className="p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base leading-5 font-semibold text-foreground">
              Riepilogo settimanale
            </h2>
            {weeklyTelemetry.activeStreakWeeks > 0 && (
              <Lozenge variant="success">
                Serie: {weeklyTelemetry.activeStreakWeeks} sett.
              </Lozenge>
            )}
          </div>

          {/* 4-Pane Weekly Summary Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-0.5">
              <div className="text-xs text-muted-foreground">Sessioni (7g)</div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-semibold font-mono text-foreground tabular-nums">
                  {weeklyTelemetry.currentWeekWorkouts}
                </span>
                <span className="text-xs text-subtlest tabular-nums">
                  prec. {weeklyTelemetry.prevWeekWorkouts}
                </span>
              </div>
            </div>

            <div className="space-y-0.5">
              <div className="text-xs text-muted-foreground">Volume totale</div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-semibold font-mono text-foreground tabular-nums">
                  {formatTonnage(weeklyTelemetry.currentWeekVolume)}
                </span>
                {weeklyTelemetry.prevWeekVolume > 0 && (
                  <span
                    className={`text-xs font-medium tabular-nums ${
                      weeklyTelemetry.volumeDeltaPercent > 0
                        ? 'text-success-text'
                        : weeklyTelemetry.volumeDeltaPercent < 0
                        ? 'text-danger-text'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {formatDelta(weeklyTelemetry.volumeDeltaPercent, { isPercent: true }).text}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-0.5">
              <div className="text-xs text-muted-foreground">Serie completate</div>
              <div className="text-lg font-semibold font-mono text-foreground tabular-nums">
                {weeklyTelemetry.currentWeekSets}
              </div>
            </div>

            <div className="space-y-0.5">
              <div className="text-xs text-muted-foreground">Durata media</div>
              <div className="text-lg font-semibold font-mono text-foreground tabular-nums">
                {weeklyTelemetry.avgDurationMinutes > 0 ? `${weeklyTelemetry.avgDurationMinutes} min` : '—'}
              </div>
            </div>
          </div>

          {/* Muscle Volume Split */}
          {weeklyTelemetry.muscleDistribution.length > 0 && (
            <div className="space-y-2.5 pt-3 border-t border-border">
              <h3 className="text-sm font-semibold text-foreground">
                Distribuzione muscolare (ultime 2 settimane)
              </h3>
              <MuscleDistributionChart items={weeklyTelemetry.muscleDistribution} />
            </div>
          )}

          {/* Activity Consistency Heatmap (Last 10 Weeks) */}
          <div className="space-y-2 pt-3 border-t border-border">
            <div className="flex items-center justify-between text-xs">
              <h3 className="text-sm font-semibold text-foreground">
                Costanza ultime 10 settimane
              </h3>
              <span className="text-muted-foreground font-mono tabular-nums">
                {activityHeatmap.totalSessionsInPeriod} sessioni
              </span>
            </div>

            <div className="flex items-stretch gap-2 w-full select-none">
              <div className="grid grid-rows-7 gap-1 text-xs text-subtlest shrink-0 pr-1">
                {DAY_LABELS.map((day, idx) => (
                  <span key={day} className="flex items-center leading-none">
                    {idx % 2 === 0 ? day : ''}
                  </span>
                ))}
              </div>

              <div className="flex-1 grid grid-cols-10 gap-1 min-w-0">
                {activityHeatmap.weeks.map((week, wIdx) => (
                  <div key={wIdx} className="grid grid-rows-7 gap-1">
                    {week.map((day) => (
                      <span
                        key={day.dateStr}
                        className={`w-full aspect-square rounded-xs ${
                          day.count >= 2
                            ? 'bg-primary'
                            : day.count === 0
                            ? 'bg-accent'
                            : ''
                        }`}
                        style={
                          day.count === 1
                            ? { backgroundColor: 'color-mix(in srgb, var(--primary) 60%, var(--muted))' }
                            : undefined
                        }
                        title={`${day.dateStr}: ${day.count} sessioni`}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 text-xs text-subtlest pt-1">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-accent inline-block" aria-hidden="true" />
                Riposo
              </span>
              <span className="inline-flex items-center gap-1">
                <span
                  className="h-2.5 w-2.5 rounded-xs inline-block"
                  style={{ backgroundColor: 'color-mix(in srgb, var(--primary) 60%, var(--muted))' }}
                  aria-hidden="true"
                />
                1 sessione
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-primary inline-block" aria-hidden="true" />
                2+ sessioni
              </span>
            </div>
          </div>
        </Card>
      )}

      {/* Search Filter */}
      {history.length >= 4 && (
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <Input
            type="text"
            aria-label="Cerca nello storico"
            placeholder="Cerca per titolo, esercizio o muscolo"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      )}

      {/* History List or Empty State */}
      {history.length === 0 ? (
        <Card elevation="sunken" className="p-8 text-center space-y-2">
          <h3 className="text-base font-semibold text-foreground">
            Nessun allenamento registrato
          </h3>
          <p className="text-sm text-muted-foreground">
            Completa e salva una sessione per consultare qui i tuoi progressi.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredHistory.map((workout) => {
            const isExpanded = expandedId === workout.id;
            const durationSec = workout.endedAt
              ? Math.max(0, Math.floor((workout.endedAt - workout.startedAt) / 1000))
              : 0;

            const totalSets = workout.exercises.reduce(
              (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
              0
            );

            const totalVolume = workout.exercises.reduce((acc, ex) => {
              return (
                acc +
                ex.sets
                  .filter((s) => s.completed)
                  .reduce((sAcc, s) => sAcc + s.weight * s.reps, 0)
              );
            }, 0);

            const dateStr = formatDate(workout.startedAt).split(' ')[0];
            const comparison = getSessionComparison(workout, history);
            const cleanTitle = workout.title.replace(/_\d{4}-\d{2}-\d{2}$/, '');

            return (
              <Card key={workout.id} elevation="default" className="p-4 space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base leading-5 font-semibold text-foreground truncate">
                        {cleanTitle}
                      </h2>
                      <Lozenge variant="neutral">{dateStr}</Lozenge>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-muted-foreground font-mono tabular-nums flex-wrap">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        {formatDuration(durationSec)}
                      </span>
                      <span>{totalSets} serie</span>
                      <span className="font-medium text-foreground">
                        {totalVolume.toLocaleString()} kg
                      </span>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="subtle"
                    size="compact"
                    onClick={() => toggleExpand(workout.id)}
                    aria-expanded={isExpanded}
                  >
                    {isExpanded ? (
                      <>
                        <ChevronDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        <span>Riduci</span>
                      </>
                    ) : (
                      <>
                        <ChevronRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        <span>Dettagli</span>
                      </>
                    )}
                  </Button>
                </div>

                {/* Comparison delta */}
                {comparison && (
                  <div className="flex items-center justify-between text-xs text-muted-foreground border-t border-border pt-2">
                    <span>
                      Rispetto alla precedente:{' '}
                      <strong
                        className={
                          comparison.volumeDelta >= 0 ? 'text-success-text' : 'text-danger-text'
                        }
                      >
                        {formatDelta(comparison.volumeDeltaPercent, { isPercent: true }).text} volume
                      </strong>
                    </span>
                    {comparison.durationDeltaMinutes !== 0 && (
                      <span className="font-mono tabular-nums">
                        {comparison.durationDeltaMinutes > 0
                          ? `+${comparison.durationDeltaMinutes} min`
                          : `${comparison.durationDeltaMinutes} min`}
                      </span>
                    )}
                  </div>
                )}

                {/* Collapsed preview */}
                {!isExpanded && (
                  <div className="text-xs text-muted-foreground space-y-1 pt-2 border-t border-border">
                    {workout.exercises.slice(0, 3).map((ex, eIdx) => (
                      <div key={ex.id || eIdx} className="truncate">
                        <span className="text-foreground font-medium">{ex.name}</span>{' '}
                        <span className="text-subtlest">
                          ({MUSCLE_GROUPS_IT[ex.muscleGroup as MuscleGroup] || ex.muscleGroup})
                        </span>
                      </div>
                    ))}
                    {workout.exercises.length > 3 && (
                      <div className="text-xs text-subtlest">
                        +{workout.exercises.length - 3} altri esercizi
                      </div>
                    )}
                  </div>
                )}

                {/* Expanded details */}
                {isExpanded && (
                  <div className="border-t border-border pt-3 space-y-3">
                    <div className="space-y-2.5">
                      {workout.exercises.map((ex, eIdx) => {
                        const completedSets = ex.sets.filter((s) => s.completed);

                        return (
                          <div key={ex.id || eIdx} className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenExerciseHistory(ex.exerciseId, ex.name, ex.muscleGroup)
                                }
                                className="text-sm font-medium text-foreground hover:text-primary text-left truncate cursor-pointer"
                              >
                                {ex.name}
                              </button>
                              <span className="text-xs text-muted-foreground shrink-0 tabular-nums">
                                {completedSets.length} serie
                              </span>
                            </div>

                            <div className="text-xs font-mono text-muted-foreground tabular-nums flex flex-wrap gap-x-2 gap-y-0.5">
                              {completedSets.map((set, sIdx) => (
                                <span key={set.id || sIdx}>
                                  {set.weight} kg × {set.reps}
                                </span>
                              ))}
                              {completedSets.length === 0 && (
                                <span className="text-subtlest font-sans">Nessuna serie completata</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-border">
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={() => setDeleteTarget(workout)}
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        <span>Elimina</span>
                      </Button>

                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => onStartFromTemplate(workout)}
                      >
                        <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        <span>Ripeti sessione</span>
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Drawer */}
      <Drawer open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Eliminare questa sessione?</DrawerTitle>
            <DrawerDescription>
              La sessione verrà rimossa definitivamente dallo storico e dalle statistiche.
            </DrawerDescription>
          </DrawerHeader>
          <DrawerFooter>
            <Button variant="default" onClick={() => setDeleteTarget(null)}>
              Annulla
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (deleteTarget) {
                  onDeleteWorkout(deleteTarget.id);
                  setDeleteTarget(null);
                }
              }}
            >
              Elimina sessione
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      {/* Exercise Progression History Drawer */}
      <ExerciseHistoryDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        historySummary={selectedExerciseSummary}
      />
    </div>
  );
}
