import { useState, useEffect } from 'react';
import { Plus, Trash2, ChevronUp, ChevronDown } from 'lucide-react';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerBody,
  DrawerFooter,
} from '../ui/drawer';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { Alert } from '../ui/alert';
import { Count } from '../ui/badge';
import { MuscleTag } from '../ui/muscle-tag';
import {
  WorkoutRoutine,
  RoutineExercise,
  UserExerciseMeta,
  MuscleGroup,
} from '../../types/workout';
import { ExerciseCombobox, SelectedExerciseItem } from './ExerciseCombobox';
import { generateId } from '../../lib/utils';
import { INITIAL_DEFAULT_ROUTINES } from '../../services/routineService';

interface RoutineEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  routineToEdit?: WorkoutRoutine | null;
  userExercises: Record<string, UserExerciseMeta>;
  onSaveRoutine: (routine: WorkoutRoutine) => void;
  onCreateCustomExercise: (name: string, muscleGroup: MuscleGroup) => void;
}

const EXTRA_TEMPLATES: WorkoutRoutine[] = [
  {
    id: 'template-push',
    title: 'Push (spinta)',
    description: 'Petto, spalle e tricipiti con esercizi multiarticolari e di isolamento',
    defaultRestSeconds: 90,
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    exercises: [
      { exerciseId: 'barbell-bench-press', name: 'Panca Piana con Bilanciere', muscleGroup: 'chest', targetSets: 4, defaultReps: 8, restSeconds: 120 },
      { exerciseId: 'incline-dumbbell-press', name: 'Spinte 30° con Manubri', muscleGroup: 'chest', targetSets: 4, defaultReps: 8, restSeconds: 90 },
      { exerciseId: 'overhead-press', name: 'Military Press con Bilanciere', muscleGroup: 'shoulders', targetSets: 4, defaultReps: 8, restSeconds: 90 },
      { exerciseId: 'dumbbell-lateral-raise', name: 'Alzate Laterali con Manubri', muscleGroup: 'shoulders', targetSets: 4, defaultReps: 12, restSeconds: 60 },
      { exerciseId: 'tricep-rope-pushdown', name: 'Push Down con Corda al Cavo', muscleGroup: 'arms', targetSets: 4, defaultReps: 10, restSeconds: 60 },
    ],
  },
  {
    id: 'template-pull',
    title: 'Pull (tirata)',
    description: 'Dorso, deltoidi posteriori e bicipiti',
    defaultRestSeconds: 90,
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    exercises: [
      { exerciseId: 'conventional-deadlift', name: 'Stacco da Terra con Bilanciere', muscleGroup: 'back', targetSets: 4, defaultReps: 6, restSeconds: 150 },
      { exerciseId: 'lat-pulldown', name: 'Lat Machine', muscleGroup: 'back', targetSets: 4, defaultReps: 8, restSeconds: 90 },
      { exerciseId: 'seated-cable-row', name: 'Pulley Basso', muscleGroup: 'back', targetSets: 4, defaultReps: 8, restSeconds: 90 },
      { exerciseId: 'face-pull', name: 'Pull Face ai Cavi', muscleGroup: 'back', targetSets: 4, defaultReps: 12, restSeconds: 60 },
      { exerciseId: 'dumbbell-hammer-curl', name: 'Curl a Martello con Manubri', muscleGroup: 'arms', targetSets: 4, defaultReps: 10, restSeconds: 60 },
    ],
  },
  {
    id: 'template-legs',
    title: 'Gambe',
    description: 'Quadricipiti, femorali, glutei e polpacci',
    defaultRestSeconds: 90,
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    exercises: [
      { exerciseId: 'barbell-back-squat', name: 'Squat con Bilanciere', muscleGroup: 'legs', targetSets: 4, defaultReps: 8, restSeconds: 120 },
      { exerciseId: 'leg-press', name: 'Pressa 45°', muscleGroup: 'legs', targetSets: 4, defaultReps: 10, restSeconds: 90 },
      { exerciseId: 'leg-extension', name: 'Leg Extension', muscleGroup: 'legs', targetSets: 4, defaultReps: 12, restSeconds: 60 },
      { exerciseId: 'lying-leg-curl', name: 'Leg Curl Sdraiato', muscleGroup: 'legs', targetSets: 4, defaultReps: 10, restSeconds: 60 },
      { exerciseId: 'standing-calf-raise', name: 'Polpacci in Piedi (Calf Raise)', muscleGroup: 'legs', targetSets: 4, defaultReps: 15, restSeconds: 60 },
    ],
  },
];

const ALL_TEMPLATES: WorkoutRoutine[] = [
  ...INITIAL_DEFAULT_ROUTINES,
  ...EXTRA_TEMPLATES,
];

export function RoutineEditorModal({
  open,
  onOpenChange,
  routineToEdit,
  userExercises,
  onSaveRoutine,
  onCreateCustomExercise,
}: RoutineEditorModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [defaultRestSeconds, setDefaultRestSeconds] = useState(90);
  const [exercises, setExercises] = useState<RoutineExercise[]>([]);
  const [comboboxOpen, setComboboxOpen] = useState(false);
  const [templatesDrawerOpen, setTemplatesDrawerOpen] = useState(false);

  useEffect(() => {
    if (routineToEdit) {
      setTitle(routineToEdit.title);
      setDescription(routineToEdit.description || '');
      setDefaultRestSeconds(routineToEdit.defaultRestSeconds ?? 90);
      setExercises(routineToEdit.exercises || []);
    } else {
      setTitle('');
      setDescription('');
      setDefaultRestSeconds(90);
      setExercises([]);
    }
  }, [routineToEdit, open]);

  const handleAddMultipleExercises = (selectedItems: SelectedExerciseItem[]) => {
    const newExercises: RoutineExercise[] = selectedItems.map((selected) => ({
      exerciseId: selected.id,
      name: selected.name,
      muscleGroup: selected.muscleGroup,
      targetSets: 4,
      defaultReps: 8,
      defaultWeight: userExercises[selected.id]?.bestWeight || 0,
      restSeconds: undefined,
    }));
    setExercises((prev) => [...prev, ...newExercises]);
  };

  const handleUpdateExercise = (index: number, patch: Partial<RoutineExercise>) => {
    setExercises((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], ...patch };
      return updated;
    });
  };

  const handleRemoveExercise = (index: number) => {
    setExercises((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMove = (from: number, to: number) => {
    if (to < 0 || to >= exercises.length) return;
    setExercises((prev) => {
      const updated = [...prev];
      const [moved] = updated.splice(from, 1);
      updated.splice(to, 0, moved);
      return updated;
    });
  };

  const handleApplyTemplate = (template: WorkoutRoutine) => {
    if (!title.trim()) {
      setTitle(template.title);
    }
    if (!description.trim()) {
      setDescription(template.description || '');
    }
    setDefaultRestSeconds(template.defaultRestSeconds || 90);
    setExercises(template.exercises.map((e) => ({ ...e })));
    setTemplatesDrawerOpen(false);
  };

  const handleSave = () => {
    if (!title.trim()) return;
    const routine: WorkoutRoutine = {
      id: routineToEdit?.id || generateId(),
      title: title.trim(),
      description: description.trim() || undefined,
      defaultRestSeconds: defaultRestSeconds > 0 ? defaultRestSeconds : 90,
      exercises,
      createdAt: routineToEdit?.createdAt || Date.now(),
      updatedAt: Date.now(),
      lastPerformedAt: routineToEdit?.lastPerformedAt,
    };
    onSaveRoutine(routine);
    onOpenChange(false);
  };

  return (
    <>
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>
              {routineToEdit ? 'Modifica scheda' : 'Nuova scheda'}
            </DrawerTitle>
          </DrawerHeader>

          <DrawerBody className="space-y-4">
            {/* Template Import Alert */}
            <Alert
              variant="info"
              title="Parti da un modello"
              action={
                <Button
                  type="button"
                  variant="default"
                  size="compact"
                  onClick={() => setTemplatesDrawerOpen(true)}
                >
                  Scegli modello
                </Button>
              }
            >
              Carica schede pronte (Push, Pull, Gambe, Upper, Lower) e personalizzale.
            </Alert>

            {/* Title Field */}
            <div className="space-y-1">
              <label htmlFor="routine-title" className="block text-xs font-medium text-muted-foreground">
                Nome scheda
              </label>
              <Input
                id="routine-title"
                type="text"
                placeholder="es. Upper A oppure Gambe"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            {/* Description Field */}
            <div className="space-y-1">
              <label htmlFor="routine-desc" className="block text-xs font-medium text-muted-foreground">
                Descrizione (opzionale)
              </label>
              <Input
                id="routine-desc"
                type="text"
                placeholder="es. Focus ipertrofia, recupero 90s"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Default Routine Rest Timer */}
            <Card elevation="sunken" className="p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="routine-rest" className="text-xs font-medium text-muted-foreground">
                  Pausa predefinita (secondi)
                </label>
                <Input
                  id="routine-rest"
                  type="text"
                  inputMode="numeric"
                  value={String(defaultRestSeconds)}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value.replace(/[^0-9]/g, ''), 10);
                    setDefaultRestSeconds(isNaN(parsed) ? 90 : Math.min(600, Math.max(10, parsed)));
                  }}
                  className="w-20 text-right font-mono tabular-nums"
                />
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {[45, 60, 90, 120, 180].map((sec) => (
                  <Button
                    key={sec}
                    type="button"
                    variant="default"
                    size="compact"
                    aria-pressed={defaultRestSeconds === sec}
                    onClick={() => setDefaultRestSeconds(sec)}
                    className="font-mono tabular-nums"
                  >
                    {sec}s
                  </Button>
                ))}
              </div>
            </Card>

            {/* Exercises List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground">
                  Esercizi ({exercises.length})
                </span>
                <span className="text-muted-foreground font-mono tabular-nums">
                  Pausa base: {defaultRestSeconds}s
                </span>
              </div>

              {exercises.length === 0 && (
                <Card elevation="sunken" className="p-6 text-center space-y-1">
                  <p className="text-sm font-medium text-foreground">
                    Nessun esercizio aggiunto
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Tocca il pulsante qui sotto per selezionare gli esercizi della scheda.
                  </p>
                </Card>
              )}

              {exercises.map((ex, idx) => (
                <Card key={ex.exerciseId + idx} elevation="default" className="p-3 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-mono text-muted-foreground tabular-nums">
                        {idx + 1}.
                      </span>
                      <span className="text-sm font-semibold text-foreground truncate">
                        {ex.name}
                      </span>
                      <MuscleTag muscleGroup={ex.muscleGroup} />
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="subtle"
                        size="iconSm"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, idx - 1)}
                        aria-label={`Sposta su ${ex.name}`}
                      >
                        <ChevronUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="subtle"
                        size="iconSm"
                        disabled={idx === exercises.length - 1}
                        onClick={() => handleMove(idx, idx + 1)}
                        aria-label={`Sposta giù ${ex.name}`}
                      >
                        <ChevronDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="subtle"
                        size="iconSm"
                        onClick={() => handleRemoveExercise(idx)}
                        aria-label={`Rimuovi ${ex.name}`}
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-muted-foreground">
                        Serie
                      </label>
                      <Input
                        type="text"
                        inputMode="numeric"
                        value={String(ex.targetSets)}
                        onChange={(e) => {
                          const val = parseInt(e.target.value.replace(/[^0-9]/g, ''), 10);
                          handleUpdateExercise(idx, {
                            targetSets: isNaN(val) ? 1 : Math.min(20, Math.max(1, val)),
                          });
                        }}
                        className="text-center font-mono tabular-nums"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-muted-foreground">
                        Rip.
                      </label>
                      <Input
                        type="text"
                        inputMode="numeric"
                        value={String(ex.defaultReps || 8)}
                        onChange={(e) => {
                          const val = parseInt(e.target.value.replace(/[^0-9]/g, ''), 10);
                          handleUpdateExercise(idx, {
                            defaultReps: isNaN(val) ? 8 : Math.min(100, Math.max(1, val)),
                          });
                        }}
                        className="text-center font-mono tabular-nums"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-muted-foreground">
                        Pausa (s)
                      </label>
                      <Input
                        type="text"
                        inputMode="numeric"
                        placeholder={String(defaultRestSeconds)}
                        value={ex.restSeconds !== undefined ? String(ex.restSeconds) : ''}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/[^0-9]/g, '');
                          const val = raw === '' ? undefined : parseInt(raw, 10);
                          handleUpdateExercise(idx, {
                            restSeconds: val !== undefined && !isNaN(val) && val > 0 ? val : undefined,
                          });
                        }}
                        className="text-center font-mono tabular-nums"
                      />
                    </div>
                  </div>
                </Card>
              ))}

              <Button
                type="button"
                variant="default"
                onClick={() => setComboboxOpen(true)}
                className="w-full"
              >
                <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Aggiungi esercizi</span>
              </Button>
            </div>
          </DrawerBody>

          <DrawerFooter>
            <Button variant="default" onClick={() => onOpenChange(false)}>
              Annulla
            </Button>
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={!title.trim() || exercises.length === 0}
            >
              Salva scheda
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      <ExerciseCombobox
        open={comboboxOpen}
        onOpenChange={setComboboxOpen}
        userExercises={userExercises}
        multiSelect={true}
        onSelectMultiple={handleAddMultipleExercises}
        alreadySelectedIds={exercises.map((e) => e.exerciseId)}
        onSelectExercise={(selected) => {
          handleAddMultipleExercises([selected]);
        }}
        onCreateCustomExercise={(name, muscleGroup) => {
          onCreateCustomExercise(name, muscleGroup);
          handleAddMultipleExercises([
            {
              id: name.toLowerCase().replace(/\s+/g, '-'),
              name,
              muscleGroup,
              isCustom: true,
            },
          ]);
        }}
      />

      {/* Templates Chooser Drawer */}
      <Drawer open={templatesDrawerOpen} onOpenChange={setTemplatesDrawerOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Scegli un modello</DrawerTitle>
          </DrawerHeader>
          <DrawerBody className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Seleziona una scheda preimpostata per caricare esercizi, serie e tempi di pausa.
            </p>
            {ALL_TEMPLATES.map((tpl) => (
              <Card
                key={tpl.id}
                elevation="default"
                onClick={() => handleApplyTemplate(tpl)}
                className="p-3 hover:bg-accent cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    {tpl.title}
                  </span>
                  <Count>{tpl.exercises.length} es.</Count>
                </div>
                {tpl.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {tpl.description}
                  </p>
                )}
              </Card>
            ))}
          </DrawerBody>
          <DrawerFooter>
            <Button variant="default" onClick={() => setTemplatesDrawerOpen(false)}>
              Annulla
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </>
  );
}
