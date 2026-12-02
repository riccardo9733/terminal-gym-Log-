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
import { Lozenge } from '../ui/badge';
import { MuscleTag } from '../ui/muscle-tag';
import { Card } from '../ui/card';
import { formatDate } from '../../lib/utils';
import { ExerciseHistorySummary } from '../../services/exerciseHistoryService';
import { formatDelta, formatTonnage } from '../../lib/asciiStats';
import { MuscleGroup } from '../../types/workout';

interface ExerciseHistoryDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  historySummary: ExerciseHistorySummary | null;
}

export function ExerciseHistoryDrawer({
  open,
  onOpenChange,
  historySummary,
}: ExerciseHistoryDrawerProps) {
  if (!historySummary) return null;

  const {
    exerciseName,
    muscleGroup,
    personalRecord,
    estimatedMaxOneRepMax,
    totalSessions,
    lifetimeVolume,
    sessionLogs,
    repRecords,
    deltaVsPrevious,
    sparklineValues,
    daysSinceLast,
    avgRestDays,
  } = historySummary;

  const minTrend = sparklineValues.length > 0 ? Math.min(...sparklineValues) : 0;
  const maxTrend = sparklineValues.length > 0 ? Math.max(...sparklineValues) : 0;
  const trendDeltaPercent =
    minTrend > 0 && maxTrend > 0 && sparklineValues.length >= 2
      ? Math.round(
          ((sparklineValues[sparklineValues.length - 1] - sparklineValues[0]) /
            sparklineValues[0]) *
            1000
        ) / 10
      : 0;

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <div className="flex items-center gap-2 flex-wrap">
            <DrawerTitle className="truncate">{exerciseName}</DrawerTitle>
            <MuscleTag muscleGroup={muscleGroup as MuscleGroup} />
          </div>
          <DrawerDescription>
            Progressione e storico delle sessioni
          </DrawerDescription>
        </DrawerHeader>

        <DrawerBody className="space-y-4">
          {/* Metrics Sunken Well */}
          <Card elevation="sunken" className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-0.5">
                <div className="text-xs text-muted-foreground">Record personale</div>
                <div className="text-lg font-semibold font-mono text-foreground tabular-nums">
                  {personalRecord > 0 ? `${personalRecord} kg` : '—'}
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="text-xs text-muted-foreground">1RM stimato</div>
                <div className="text-lg font-semibold font-mono text-foreground tabular-nums">
                  {estimatedMaxOneRepMax > 0 ? `${estimatedMaxOneRepMax} kg` : '—'}
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="text-xs text-muted-foreground">Sessioni</div>
                <div className="text-lg font-semibold font-mono text-foreground tabular-nums">
                  {totalSessions}
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="text-xs text-muted-foreground">Volume totale</div>
                <div className="text-lg font-semibold font-mono text-foreground tabular-nums">
                  {formatTonnage(lifetimeVolume)}
                </div>
              </div>
            </div>

            {/* 1RM Trend Bars */}
            {sparklineValues.length >= 2 && (
              <div className="space-y-2 pt-3 border-t border-border">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-muted-foreground">
                    Andamento 1RM (ultime {sparklineValues.length} sessioni)
                  </span>
                  {trendDeltaPercent !== 0 && (
                    <span
                      className={`font-semibold tabular-nums ${
                        trendDeltaPercent > 0 ? 'text-success-text' : 'text-danger-text'
                      }`}
                    >
                      {formatDelta(trendDeltaPercent, { isPercent: true }).text}
                    </span>
                  )}
                </div>
                <div className="flex items-end gap-1 h-10">
                  {sparklineValues.map((val, idx) => {
                    const range = maxTrend - minTrend;
                    const heightPercent =
                      range > 0 ? Math.max(20, Math.round(((val - minTrend) / range) * 100)) : 60;
                    return (
                      <div
                        key={idx}
                        className="flex-1 bg-primary rounded-t-xs transition-all"
                        style={{ height: `${heightPercent}%` }}
                        title={`${val} kg`}
                      />
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-xs font-mono text-subtlest tabular-nums">
                  <span>Min: {minTrend} kg</span>
                  <span>Ultimo: {sparklineValues[sparklineValues.length - 1]} kg</span>
                </div>
              </div>
            )}

            {/* Rep-Range PRs */}
            {repRecords && (repRecords.oneRM > 0 || repRecords.fiveRM > 0) && (
              <div className="space-y-2 pt-3 border-t border-border">
                <div className="text-xs font-medium text-muted-foreground">
                  Record per ripetizioni
                </div>
                <div className="grid grid-cols-5 gap-1.5 text-center text-xs">
                  {[
                    { label: '1RM', weight: repRecords.oneRM },
                    { label: '3RM', weight: repRecords.threeRM },
                    { label: '5RM', weight: repRecords.fiveRM },
                    { label: '8RM', weight: repRecords.eightRM },
                    { label: '10RM', weight: repRecords.tenRM },
                  ].map((rep) => (
                    <div key={rep.label} className="space-y-0.5">
                      <div className="text-muted-foreground">{rep.label}</div>
                      <div className="font-mono font-semibold text-foreground tabular-nums">
                        {rep.weight > 0 ? `${rep.weight} kg` : '—'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Cadence & Delta */}
          {(deltaVsPrevious || daysSinceLast !== null) && (
            <div className="flex items-center justify-between text-xs text-muted-foreground flex-wrap gap-2">
              {daysSinceLast !== null && (
                <span>
                  Ultima volta:{' '}
                  <strong className="text-foreground">
                    {daysSinceLast === 0 ? 'Oggi' : `${daysSinceLast} giorni fa`}
                  </strong>
                  {avgRestDays !== null && (
                    <span className="text-subtlest"> (ogni ~{avgRestDays} gg)</span>
                  )}
                </span>
              )}
              {deltaVsPrevious && (
                <span>
                  Carico:{' '}
                  <strong
                    className={
                      deltaVsPrevious.weightDelta > 0
                        ? 'text-success-text'
                        : deltaVsPrevious.weightDelta < 0
                        ? 'text-danger-text'
                        : 'text-foreground'
                    }
                  >
                    {formatDelta(deltaVsPrevious.weightDelta, { unit: ' kg' }).text}
                  </strong>
                </span>
              )}
            </div>
          )}

          {/* Sessions Timeline */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-foreground">
              Cronologia ({sessionLogs.length})
            </h3>

            {sessionLogs.length === 0 ? (
              <Card elevation="sunken" className="p-6 text-center space-y-1">
                <p className="text-sm font-medium text-foreground">
                  Nessuna sessione registrata
                </p>
                <p className="text-xs text-muted-foreground">
                  I carichi e le ripetizioni salvati appariranno qui.
                </p>
              </Card>
            ) : (
              <div className="space-y-2">
                {sessionLogs.map((log) => (
                  <Card key={log.workoutId} elevation="default" className="p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm font-semibold text-foreground truncate">
                          {log.workoutTitle.replace(/_\d{4}-\d{2}-\d{2}$/, '')}
                        </span>
                        {log.isPR && <Lozenge variant="success">Record</Lozenge>}
                      </div>
                      <span className="text-xs font-mono text-muted-foreground shrink-0 tabular-nums">
                        {formatDate(log.date).split(' ')[0]}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {log.sets.map((set) => (
                        <Lozenge
                          key={set.id}
                          variant={
                            set.isWarmup
                              ? 'warning'
                              : set.weight === log.bestWeight
                              ? 'info'
                              : 'neutral'
                          }
                          className="font-mono tabular-nums font-normal"
                        >
                          {set.isWarmup ? 'R' : `${set.setIndex}.`} {set.weight} kg × {set.reps}
                        </Lozenge>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-border text-xs text-muted-foreground font-mono tabular-nums">
                      <span>Volume: {formatTonnage(log.totalVolume)}</span>
                      <span>1RM stimato: {log.estimatedOneRepMax} kg</span>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </DrawerBody>

        <DrawerFooter>
          <Button variant="default" onClick={() => onOpenChange(false)} className="w-full">
            Chiudi
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
