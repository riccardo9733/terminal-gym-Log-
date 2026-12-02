import { useState, useMemo, useEffect } from 'react';
import { Plus, Check } from 'lucide-react';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from '../ui/drawer';
import {
  Command,
  CommandInput,
  CommandList,
  CommandGroup,
  CommandItem,
} from '../ui/command';
import { Lozenge } from '../ui/badge';
import { MuscleTag } from '../ui/muscle-tag';
import { Button } from '../ui/button';
import {
  DEFAULT_EXERCISES,
  MUSCLE_FILTER_OPTIONS,
  MUSCLE_GROUPS_IT,
} from '../../data/default-exercises';
import { UserExerciseMeta, MuscleGroup } from '../../types/workout';
import { slugify, cn } from '../../lib/utils';

export interface SelectedExerciseItem {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  isCustom: boolean;
}

interface ExerciseComboboxProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userExercises: Record<string, UserExerciseMeta>;
  onSelectExercise: (exercise: SelectedExerciseItem) => void;
  onCreateCustomExercise: (name: string, muscleGroup: MuscleGroup) => void;
  multiSelect?: boolean;
  onSelectMultiple?: (exercises: SelectedExerciseItem[]) => void;
  alreadySelectedIds?: string[];
}

interface MergedExerciseItem {
  id: string;
  name: string;
  nameIt?: string;
  muscleGroup: MuscleGroup;
  usageCount: number;
  lastUsedAt: number;
  isCustom: boolean;
  aliases?: string[];
}

function normalizeSearchText(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[°'"]/g, '')
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function ExerciseCombobox({
  open,
  onOpenChange,
  userExercises,
  onSelectExercise,
  onCreateCustomExercise,
  multiSelect = false,
  onSelectMultiple,
  alreadySelectedIds = [],
}: ExerciseComboboxProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'all'>('all');
  const [batchSelected, setBatchSelected] = useState<Map<string, SelectedExerciseItem>>(new Map());

  useEffect(() => {
    if (open) {
      setBatchSelected(new Map());
      setSearchQuery('');
    }
  }, [open]);

  const mergedExercises = useMemo(() => {
    const map = new Map<string, MergedExerciseItem>();

    for (const def of DEFAULT_EXERCISES) {
      map.set(def.id, {
        id: def.id,
        name: def.name,
        nameIt: def.nameIt,
        muscleGroup: def.muscleGroup,
        usageCount: 0,
        lastUsedAt: 0,
        isCustom: false,
        aliases: def.aliases,
      });
    }

    for (const [id, userEx] of Object.entries(userExercises)) {
      const existing = map.get(id);
      if (existing) {
        existing.usageCount = userEx.usageCount || 0;
        existing.lastUsedAt = userEx.lastUsedAt || 0;
        existing.isCustom = userEx.isCustom;
      } else {
        map.set(id, {
          id,
          name: userEx.name,
          muscleGroup: userEx.muscleGroup,
          usageCount: userEx.usageCount || 0,
          lastUsedAt: userEx.lastUsedAt || 0,
          isCustom: true,
        });
      }
    }

    const list = Array.from(map.values());
    list.sort((a, b) => {
      if (b.usageCount !== a.usageCount) return b.usageCount - a.usageCount;
      if (b.lastUsedAt !== a.lastUsedAt) return b.lastUsedAt - a.lastUsedAt;
      const nameA = a.nameIt || a.name;
      const nameB = b.nameIt || b.name;
      return nameA.localeCompare(nameB);
    });

    return list;
  }, [userExercises]);

  const filteredList = useMemo(() => {
    const qClean = normalizeSearchText(searchQuery);
    const tokens = qClean.split(' ').filter(Boolean);

    return mergedExercises.filter((item) => {
      if (selectedMuscle !== 'all' && item.muscleGroup !== selectedMuscle) {
        return false;
      }
      if (tokens.length === 0) return true;

      const normName = normalizeSearchText(item.name);
      const normNameIt = item.nameIt ? normalizeSearchText(item.nameIt) : '';
      const normMuscle = normalizeSearchText(item.muscleGroup);
      const normMuscleIt = normalizeSearchText(MUSCLE_GROUPS_IT[item.muscleGroup] || '');
      const normAliases = item.aliases?.map(normalizeSearchText) || [];

      return tokens.every((token) => {
        return (
          normName.includes(token) ||
          normNameIt.includes(token) ||
          normMuscle.includes(token) ||
          normMuscleIt.includes(token) ||
          normAliases.some((a) => a.includes(token))
        );
      });
    });
  }, [mergedExercises, searchQuery, selectedMuscle]);

  const exactMatchExists = useMemo(() => {
    const targetSlug = slugify(searchQuery);
    const norm = normalizeSearchText(searchQuery);
    return mergedExercises.some(
      (item) =>
        item.id === targetSlug ||
        normalizeSearchText(item.name) === norm ||
        (item.nameIt && normalizeSearchText(item.nameIt) === norm)
    );
  }, [mergedExercises, searchQuery]);

  const toggleBatchItem = (item: MergedExerciseItem) => {
    setBatchSelected((prev) => {
      const next = new Map(prev);
      if (next.has(item.id)) {
        next.delete(item.id);
      } else {
        next.set(item.id, {
          id: item.id,
          name: item.nameIt || item.name,
          muscleGroup: item.muscleGroup,
          isCustom: item.isCustom,
        });
      }
      return next;
    });
  };

  const handleSelectSingle = (item: MergedExerciseItem) => {
    onSelectExercise({
      id: item.id,
      name: item.nameIt || item.name,
      muscleGroup: item.muscleGroup,
      isCustom: item.isCustom,
    });
    onOpenChange(false);
    setSearchQuery('');
  };

  const handleConfirmBatch = () => {
    if (!onSelectMultiple) return;
    const selectedList = Array.from(batchSelected.values());
    if (selectedList.length > 0) {
      onSelectMultiple(selectedList);
    }
    onOpenChange(false);
    setSearchQuery('');
  };

  const handleCreateCustom = () => {
    if (!searchQuery.trim()) return;
    const name = searchQuery.trim();
    const muscle = selectedMuscle === 'all' ? 'other' : selectedMuscle;
    onCreateCustomExercise(name, muscle);

    const newItem: SelectedExerciseItem = {
      id: slugify(name),
      name,
      muscleGroup: muscle,
      isCustom: true,
    };

    if (multiSelect && onSelectMultiple) {
      setBatchSelected((prev) => new Map(prev).set(newItem.id, newItem));
    } else {
      onSelectExercise(newItem);
      onOpenChange(false);
    }
    setSearchQuery('');
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[90dvh] flex flex-col">
        <DrawerHeader>
          <DrawerTitle>
            {multiSelect ? 'Seleziona esercizi' : 'Aggiungi esercizio'}
          </DrawerTitle>
        </DrawerHeader>

        {/* Muscle group filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto px-6 pb-3 no-scrollbar">
          {MUSCLE_FILTER_OPTIONS.map((opt) => (
            <Button
              key={opt.value}
              type="button"
              variant="default"
              size="compact"
              aria-pressed={selectedMuscle === opt.value}
              onClick={() => setSelectedMuscle(opt.value)}
              className="shrink-0"
            >
              {opt.label}
            </Button>
          ))}
        </div>

        <Command className="flex-1 overflow-hidden border-x-0 border-b-0 rounded-none" shouldFilter={false}>
          <CommandInput
            placeholder="Cerca esercizio (es. Panca piana, Squat)..."
            value={searchQuery}
            onValueChange={setSearchQuery}
          />

          <CommandList className="max-h-[50dvh] overflow-y-auto px-4">
            {searchQuery.trim().length > 1 && !exactMatchExists && (
              <div className="py-2 border-b border-border">
                <Button
                  type="button"
                  variant="default"
                  onClick={handleCreateCustom}
                  className="w-full justify-between"
                >
                  <span className="flex items-center gap-2 truncate">
                    <Plus className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span className="truncate">Crea &quot;{searchQuery.trim()}&quot;</span>
                  </span>
                  <Lozenge variant="info">Nuovo</Lozenge>
                </Button>
              </div>
            )}

            {filteredList.length === 0 && !searchQuery.trim() ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                Nessun esercizio trovato per questo gruppo muscolare.
              </div>
            ) : (
              <CommandGroup heading={`Risultati (${filteredList.length})`}>
                {filteredList.map((item) => {
                  const isBatchChosen = batchSelected.has(item.id);
                  const isAlreadyInSheet = alreadySelectedIds.includes(item.id);

                  return (
                    <CommandItem
                      key={item.id}
                      value={item.id}
                      onSelect={() => {
                        if (multiSelect) {
                          toggleBatchItem(item);
                        } else {
                          handleSelectSingle(item);
                        }
                      }}
                      className={cn(
                        'flex items-center justify-between gap-2 py-2.5 px-3 rounded-md cursor-pointer',
                        isBatchChosen && 'bg-selected text-selected-foreground'
                      )}
                    >
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-medium text-sm truncate">
                            {item.nameIt || item.name}
                          </span>
                          {item.isCustom && <Lozenge variant="warning">Personale</Lozenge>}
                          {isAlreadyInSheet && <Lozenge variant="neutral">In scheda</Lozenge>}
                        </div>
                        {item.nameIt && item.nameIt !== item.name && (
                          <span className="text-xs text-muted-foreground truncate">
                            {item.name}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {multiSelect ? (
                          <Button
                            type="button"
                            variant={isBatchChosen ? 'primary' : 'default'}
                            size="compact"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleBatchItem(item);
                            }}
                          >
                            {isBatchChosen ? (
                              <>
                                <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                                <span>Selezionato</span>
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                                <span>Aggiungi</span>
                              </>
                            )}
                          </Button>
                        ) : (
                          <>
                            {item.usageCount > 0 && (
                              <span className="text-xs text-muted-foreground font-mono tabular-nums">
                                {item.usageCount}×
                              </span>
                            )}
                            <MuscleTag muscleGroup={item.muscleGroup} />
                          </>
                        )}
                      </div>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            )}
          </CommandList>
        </Command>

        {multiSelect && (
          <div className="px-6 py-4 border-t border-border bg-popover flex items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">
              Selezionati:{' '}
              <strong className="text-foreground font-mono tabular-nums">
                {batchSelected.size}
              </strong>
            </span>
            <div className="flex items-center gap-2">
              <Button variant="default" size="sm" onClick={() => onOpenChange(false)}>
                Annulla
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={batchSelected.size === 0}
                onClick={handleConfirmBatch}
              >
                Aggiungi ({batchSelected.size})
              </Button>
            </div>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}
