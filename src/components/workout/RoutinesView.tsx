import { useState, useMemo } from 'react';
import {
  ChevronRight,
  ChevronDown,
  Edit2,
  Copy,
  Trash2,
  MoreHorizontal,
  Plus,
  Play,
  Search,
} from 'lucide-react';
import { WorkoutRoutine, WorkoutSession, MuscleGroup } from '../../types/workout';
import { Button } from '../ui/button';
import { Count } from '../ui/badge';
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
import { getRoutineAnalytics, RoutineAnalytics } from '../../services/statsService';
import { formatDelta } from '../../lib/asciiStats';
import { MUSCLE_GROUPS_IT } from '../../data/default-exercises';
import { MuscleDistributionChart } from './MuscleDistributionChart';

interface RoutinesViewProps {
  routines: WorkoutRoutine[];
  history?: WorkoutSession[];
  onStartRoutine: (routine: WorkoutRoutine) => void;
  onEditRoutine: (routine: WorkoutRoutine) => void;
  onDeleteRoutine: (routineId: string) => void;
  onSaveRoutine: (routine: WorkoutRoutine) => void;
  onCreateNewRoutine: () => void;
}

export function RoutinesView({
  routines,
  history = [],
  onStartRoutine,
  onEditRoutine,
  onDeleteRoutine,
  onSaveRoutine,
  onCreateNewRoutine,
}: RoutinesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRoutineIds, setExpandedRoutineIds] = useState<Record<string, boolean>>({});
  const [routineOptionsTarget, setRoutineOptionsTarget] = useState<WorkoutRoutine | null>(null);
  const [deleteConfirmTarget, setDeleteConfirmTarget] = useState<WorkoutRoutine | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedRoutineIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredRoutines = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q || routines.length < 5) return routines;
    return routines.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q) ||
        r.exercises.some(
          (e) =>
            e.name.toLowerCase().includes(q) ||
            (MUSCLE_GROUPS_IT[e.muscleGroup] || e.muscleGroup).toLowerCase().includes(q)
        )
    );
  }, [routines, searchQuery]);

  const analyticsMap = useMemo(() => {
    const map: Record<string, RoutineAnalytics> = {};
    routines.forEach((r) => {
      map[r.id] = getRoutineAnalytics(r, history);
    });
    return map;
  }, [routines, history]);

  const handleDuplicate = (routine: WorkoutRoutine) => {
    const cloned: WorkoutRoutine = {
      ...routine,
      id: generateId(),
      title: `${routine.title} (copia)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      lastPerformedAt: undefined,
    };
    onSaveRoutine(cloned);
  };

  const selectedTargetAnalytics = routineOptionsTarget ? analyticsMap[routineOptionsTarget.id] : null;

  return (
    <div className="flex-1 flex flex-col space-y-4 px-4 pt-4 pb-24 font-sans">
      {/* Page Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl leading-7 font-semibold text-foreground">Schede</h1>
          <Count>{routines.length}</Count>
        </div>

        <Button variant="primary" size="sm" onClick={onCreateNewRoutine}>
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Nuova scheda</span>
        </Button>
      </div>

      {/* Search input when routines >= 5 */}
      {routines.length >= 5 && (
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <Input
            type="text"
            aria-label="Cerca tra le schede"
            placeholder="Cerca scheda o esercizio"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      )}

      {/* Empty State */}
      {routines.length === 0 && (
        <Card elevation="sunken" className="p-8 text-center space-y-3">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-foreground">
              Nessuna scheda salvata
            </h3>
            <p className="text-sm text-muted-foreground max-w-xs mx-auto">
              Crea una scheda con i tuoi esercizi preferiti per avviare ogni allenamento con un tocco.
            </p>
          </div>
          <Button variant="primary" onClick={onCreateNewRoutine}>
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Crea prima scheda</span>
          </Button>
        </Card>
      )}

      {/* Routines List */}
      <div className="space-y-3">
        {filteredRoutines.map((routine) => {
          const isExpanded = Boolean(expandedRoutineIds[routine.id]);
          const analytics = analyticsMap[routine.id];

          return (
            <Card key={routine.id} elevation="default" className="p-4 space-y-3">
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base leading-5 font-semibold text-foreground truncate">
                      {routine.title}
                    </h2>
                    <Count>{routine.exercises.length} es.</Count>
                  </div>
                  {routine.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {routine.description}
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  variant="subtle"
                  size="iconSm"
                  onClick={() => setRoutineOptionsTarget(routine)}
                  aria-label={`Opzioni per ${routine.title}`}
                >
                  <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </Button>
              </div>

              {/* Telemetry summary */}
              <div className="flex items-center justify-between flex-wrap gap-2 text-xs text-muted-foreground font-mono tabular-nums">
                <div className="flex items-center gap-3">
                  <span className="text-foreground font-medium">
                    {analytics?.plannedSetsTotal || 0} serie
                  </span>
                  <span>Pausa {routine.defaultRestSeconds ?? 90}s</span>
                </div>

                {analytics && analytics.executionCount > 0 ? (
                  <div className="flex items-center gap-2">
                    <span>{analytics.executionCount} sessioni</span>
                    {analytics.avgDurationMinutes > 0 && (
                      <span>~{analytics.avgDurationMinutes} min</span>
                    )}
                    {analytics.tonnageProgressionDeltaPercent !== undefined && (
                      <span
                        className={`font-semibold ${
                          analytics.tonnageProgressionDeltaPercent > 0
                            ? 'text-success-text'
                            : analytics.tonnageProgressionDeltaPercent < 0
                            ? 'text-danger-text'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {formatDelta(analytics.tonnageProgressionDeltaPercent, { isPercent: true }).text}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="font-sans text-subtlest">Mai eseguita</span>
                )}
              </div>

              {/* Muscle distribution inline */}
              {analytics && analytics.plannedMuscleSplit.length > 0 && (
                <div className="text-xs text-muted-foreground truncate">
                  {analytics.plannedMuscleSplit
                    .map((split) => {
                      const muscleLabel =
                        MUSCLE_GROUPS_IT[split.muscleGroup as MuscleGroup] || split.muscleGroup;
                      return `${muscleLabel}: ${split.sets}`;
                    })
                    .join(' · ')}
                </div>
              )}

              {/* Expandable Exercise Details */}
              <div className="border-t border-border pt-2 space-y-2">
                <button
                  type="button"
                  onClick={() => toggleExpand(routine.id)}
                  aria-expanded={isExpanded}
                  className="flex items-center gap-1.5 text-xs font-medium text-primary hover:underline cursor-pointer"
                >
                  {isExpanded ? (
                    <>
                      <ChevronDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>Nascondi esercizi</span>
                    </>
                  ) : (
                    <>
                      <ChevronRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>Mostra esercizi ({routine.exercises.length})</span>
                    </>
                  )}
                </button>

                {isExpanded && (
                  <div className="space-y-1.5 pt-1">
                    {routine.exercises.map((ex, eIdx) => {
                      const muscleLabel =
                        MUSCLE_GROUPS_IT[ex.muscleGroup as MuscleGroup] || ex.muscleGroup;
                      return (
                        <div
                          key={ex.exerciseId + eIdx}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="truncate">
                            <span className="text-foreground font-medium">{ex.name}</span>{' '}
                            <span className="text-subtlest">({muscleLabel})</span>
                          </div>
                          <div className="shrink-0 font-mono tabular-nums text-muted-foreground">
                            {ex.targetSets}×{ex.defaultReps}
                            {ex.defaultWeight ? ` · ${ex.defaultWeight} kg` : ''}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Start Routine Action */}
              <Button
                variant="default"
                size="sm"
                onClick={() => onStartRoutine(routine)}
                className="w-full"
              >
                <Play className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Avvia allenamento</span>
              </Button>
            </Card>
          );
        })}
      </div>

      {/* Routine Options Bottom Drawer */}
      <Drawer
        open={Boolean(routineOptionsTarget)}
        onOpenChange={(open) => !open && setRoutineOptionsTarget(null)}
      >
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{routineOptionsTarget?.title}</DrawerTitle>
            <DrawerDescription>
              {routineOptionsTarget?.exercises.length} esercizi preimpostati
            </DrawerDescription>
          </DrawerHeader>

          <DrawerBody className="space-y-4">
            {selectedTargetAnalytics && (
              <Card elevation="sunken" className="p-4 space-y-3">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <div className="text-xs text-muted-foreground">Serie</div>
                    <div className="text-base font-semibold font-mono text-foreground tabular-nums">
                      {selectedTargetAnalytics.plannedSetsTotal}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Sessioni</div>
                    <div className="text-base font-semibold font-mono text-foreground tabular-nums">
                      {selectedTargetAnalytics.executionCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Durata media</div>
                    <div className="text-base font-semibold font-mono text-foreground tabular-nums">
                      {selectedTargetAnalytics.avgDurationMinutes > 0
                        ? `${selectedTargetAnalytics.avgDurationMinutes} min`
                        : '—'}
                    </div>
                  </div>
                </div>

                {selectedTargetAnalytics.plannedMuscleSplit.length > 0 && (
                  <div className="pt-3 border-t border-border">
                    <MuscleDistributionChart
                      items={selectedTargetAnalytics.plannedMuscleSplit}
                      totalSets={selectedTargetAnalytics.plannedSetsTotal}
                    />
                  </div>
                )}
              </Card>
            )}

            <div className="space-y-2">
              <Button
                type="button"
                variant="default"
                onClick={() => {
                  if (routineOptionsTarget) {
                    const target = routineOptionsTarget;
                    setRoutineOptionsTarget(null);
                    onEditRoutine(target);
                  }
                }}
                className="w-full justify-start"
              >
                <Edit2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Modifica scheda</span>
              </Button>

              <Button
                type="button"
                variant="default"
                onClick={() => {
                  if (routineOptionsTarget) {
                    const target = routineOptionsTarget;
                    setRoutineOptionsTarget(null);
                    handleDuplicate(target);
                  }
                }}
                className="w-full justify-start"
              >
                <Copy className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Duplica scheda</span>
              </Button>

              <Button
                type="button"
                variant="default"
                onClick={() => {
                  if (routineOptionsTarget) {
                    const target = routineOptionsTarget;
                    setRoutineOptionsTarget(null);
                    setDeleteConfirmTarget(target);
                  }
                }}
                className="w-full justify-start"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Elimina scheda</span>
              </Button>
            </div>
          </DrawerBody>

          <DrawerFooter>
            <Button
              type="button"
              variant="default"
              onClick={() => setRoutineOptionsTarget(null)}
            >
              Chiudi
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      {/* Delete Routine Confirmation Drawer */}
      <Drawer
        open={Boolean(deleteConfirmTarget)}
        onOpenChange={(open) => !open && setDeleteConfirmTarget(null)}
      >
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Eliminare la scheda?</DrawerTitle>
            <DrawerDescription>
              La scheda &quot;{deleteConfirmTarget?.title}&quot; verrà rimossa. Le sessioni già salvate nello storico resteranno intatte.
            </DrawerDescription>
          </DrawerHeader>
          <DrawerFooter>
            <Button variant="default" onClick={() => setDeleteConfirmTarget(null)}>
              Annulla
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (deleteConfirmTarget) {
                  onDeleteRoutine(deleteConfirmTarget.id);
                  setDeleteConfirmTarget(null);
                }
              }}
            >
              Elimina scheda
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
