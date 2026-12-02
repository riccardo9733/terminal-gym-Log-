import { Clock, Play, Plus } from 'lucide-react';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerBody,
} from '../ui/drawer';
import { Button } from '../ui/button';
import { Count } from '../ui/badge';
import { Card } from '../ui/card';
import { WorkoutRoutine } from '../../types/workout';
import { formatShortDate } from '../../lib/utils';

interface StartWorkoutDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  routines: WorkoutRoutine[];
  onStartEmpty: () => void;
  onStartRoutine: (routine: WorkoutRoutine) => void;
  onCreateRoutine: () => void;
}

export function StartWorkoutDrawer({
  open,
  onOpenChange,
  routines,
  onStartEmpty,
  onStartRoutine,
  onCreateRoutine,
}: StartWorkoutDrawerProps) {
  const handleStartEmpty = () => {
    onStartEmpty();
    onOpenChange(false);
  };

  const handleStartRoutine = (routine: WorkoutRoutine) => {
    onStartRoutine(routine);
    onOpenChange(false);
  };

  const handleCreate = () => {
    onOpenChange(false);
    onCreateRoutine();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Inizia allenamento</DrawerTitle>
          <DrawerDescription>
            Seleziona una scheda salvata o avvia una sessione libera.
          </DrawerDescription>
        </DrawerHeader>

        <DrawerBody className="space-y-5 pb-6">
          <Card elevation="sunken" className="p-4 space-y-3">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-foreground">Sessione libera</h3>
              <p className="text-sm text-muted-foreground">
                Inizia senza scheda preimpostata e aggiungi gli esercizi sul momento.
              </p>
            </div>
            <Button variant="primary" onClick={handleStartEmpty} className="w-full">
              <Play className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Avvia sessione libera</span>
            </Button>
          </Card>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">
                Le tue schede ({routines.length})
              </h3>
              <Button variant="subtle" size="compact" onClick={handleCreate}>
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Nuova</span>
              </Button>
            </div>

            <div className="space-y-2 max-h-[40dvh] overflow-y-auto">
              {routines.map((routine) => (
                <Card
                  key={routine.id}
                  elevation="default"
                  onClick={() => handleStartRoutine(routine)}
                  className="p-3 hover:bg-accent cursor-pointer flex items-center justify-between gap-3 select-none"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground truncate">
                        {routine.title}
                      </span>
                      <Count>{routine.exercises.length} es.</Count>
                    </div>
                    {routine.lastPerformedAt && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        <span>Svolta il {formatShortDate(routine.lastPerformedAt)}</span>
                      </div>
                    )}
                  </div>

                  <Play className="h-4 w-4 text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </Card>
              ))}

              {routines.length === 0 && (
                <Card elevation="sunken" className="p-4 text-center text-sm text-muted-foreground">
                  Nessuna scheda creata finora.
                </Card>
              )}
            </div>
          </div>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
