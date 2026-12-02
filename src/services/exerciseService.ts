import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { UserExerciseMeta, MuscleGroup, WorkoutSession } from '../types/workout';
import { slugify } from '../lib/utils';

const LOCAL_STORAGE_EXERCISES_KEY = 'terminal_gym_custom_exercises';

export const exerciseService = {
  // Fetch user exercise dictionary
  async getUserExercises(userId: string): Promise<Record<string, UserExerciseMeta>> {
    const localRaw = localStorage.getItem(`${LOCAL_STORAGE_EXERCISES_KEY}_${userId}`);
    const localMap: Record<string, UserExerciseMeta> = localRaw ? JSON.parse(localRaw) : {};

    if (!isFirebaseConfigured || !db || userId === 'demo-user') {
      return localMap;
    }

    try {
      const docRef = doc(db, 'users', userId, 'meta', 'exercises');
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        const firestoreMap = snapshot.data() as Record<string, UserExerciseMeta>;
        const merged = { ...firestoreMap, ...localMap };
        localStorage.setItem(`${LOCAL_STORAGE_EXERCISES_KEY}_${userId}`, JSON.stringify(merged));
        return merged;
      }
    } catch (error) {
      console.warn('Error reading exercises meta from Firestore:', error);
    }

    return localMap;
  },

  // Record exercise usage and update PR
  async recordExerciseUsage(
    userId: string,
    exerciseId: string,
    name: string,
    muscleGroup: MuscleGroup,
    weight?: number,
    isCustom = false
  ): Promise<UserExerciseMeta> {
    const existingMap = await this.getUserExercises(userId);
    const existing = existingMap[exerciseId];

    const currentBest = existing?.bestWeight ?? 0;
    const newBest = weight && weight > currentBest ? weight : currentBest;

    const updatedItem: UserExerciseMeta = {
      id: exerciseId,
      name,
      muscleGroup,
      isCustom: isCustom || (existing?.isCustom ?? false),
      usageCount: (existing?.usageCount || 0) + 1,
      lastUsedAt: Date.now(),
      bestWeight: newBest > 0 ? newBest : undefined,
    };

    const updatedMap = {
      ...existingMap,
      [exerciseId]: updatedItem,
    };

    localStorage.setItem(
      `${LOCAL_STORAGE_EXERCISES_KEY}_${userId}`,
      JSON.stringify(updatedMap)
    );

    if (isFirebaseConfigured && db && userId !== 'demo-user') {
      const docRef = doc(db, 'users', userId, 'meta', 'exercises');
      const sanitized = JSON.parse(JSON.stringify(updatedMap));
      setDoc(docRef, sanitized, { merge: true }).catch((err) => {
        console.warn('Error syncing exercise meta to Firestore:', err);
      });
    }

    return updatedItem;
  },

  // Create custom exercise inline
  async createCustomExercise(
    userId: string,
    name: string,
    muscleGroup: MuscleGroup = 'other'
  ): Promise<UserExerciseMeta> {
    const id = slugify(name);
    return this.recordExerciseUsage(userId, id, name, muscleGroup, undefined, true);
  },

  // Record usage metadata for all exercises in a completed session
  async recordSessionUsage(
    userId: string,
    session: WorkoutSession
  ): Promise<Record<string, UserExerciseMeta>> {
    const existingMap = await this.getUserExercises(userId);
    const updatedMap: Record<string, UserExerciseMeta> = { ...existingMap };
    const now = Date.now();

    for (const ex of session.exercises) {
      const hasCompletedSet = ex.sets.some((s) => s.completed);
      if (!hasCompletedSet) continue;

      const existing = updatedMap[ex.exerciseId];
      updatedMap[ex.exerciseId] = {
        id: ex.exerciseId,
        name: ex.name,
        muscleGroup: ex.muscleGroup,
        isCustom: existing?.isCustom ?? false,
        usageCount: (existing?.usageCount || 0) + 1,
        lastUsedAt: now,
        bestWeight: existing?.bestWeight,
      };
    }

    localStorage.setItem(
      `${LOCAL_STORAGE_EXERCISES_KEY}_${userId}`,
      JSON.stringify(updatedMap)
    );

    if (isFirebaseConfigured && db && userId !== 'demo-user') {
      const docRef = doc(db, 'users', userId, 'meta', 'exercises');
      const sanitized = JSON.parse(JSON.stringify(updatedMap));
      setDoc(docRef, sanitized).catch((err) => {
        console.warn('Error syncing exercise meta to Firestore:', err);
      });
    }

    return updatedMap;
  },

  // Reconcile cached bestWeight PRs against actual completed workout history
  async reconcileBestWeights(
    userId: string,
    history: WorkoutSession[]
  ): Promise<Record<string, UserExerciseMeta>> {
    const existingMap = await this.getUserExercises(userId);

    const actualBestMap: Record<string, number> = {};
    const latestMetaFromHistory: Record<
      string,
      { name: string; muscleGroup: MuscleGroup; lastUsedAt: number }
    > = {};

    for (const workout of history) {
      for (const ex of workout.exercises) {
        const prevMeta = latestMetaFromHistory[ex.exerciseId];
        if (!prevMeta || workout.startedAt > prevMeta.lastUsedAt) {
          latestMetaFromHistory[ex.exerciseId] = {
            name: ex.name,
            muscleGroup: ex.muscleGroup,
            lastUsedAt: workout.startedAt,
          };
        }

        for (const s of ex.sets) {
          if (!s.isWarmup && s.weight > 0 && (s.completed || s.reps > 0)) {
            if (s.weight > (actualBestMap[ex.exerciseId] ?? 0)) {
              actualBestMap[ex.exerciseId] = s.weight;
            }
          }
        }
      }
    }

    let changed = false;
    const updatedMap: Record<string, UserExerciseMeta> = {};

    for (const [id, meta] of Object.entries(existingMap)) {
      const actualBest = actualBestMap[id];
      const nextBest = actualBest && actualBest > 0 ? actualBest : undefined;
      if (meta.bestWeight !== nextBest) {
        changed = true;
      }
      const nextMeta: UserExerciseMeta = { ...meta };
      if (nextBest !== undefined) {
        nextMeta.bestWeight = nextBest;
      } else {
        delete nextMeta.bestWeight;
      }
      updatedMap[id] = nextMeta;
    }

    for (const [id, actualBest] of Object.entries(actualBestMap)) {
      if (!updatedMap[id] && actualBest > 0) {
        const info = latestMetaFromHistory[id];
        updatedMap[id] = {
          id,
          name: info.name,
          muscleGroup: info.muscleGroup,
          isCustom: false,
          usageCount: 1,
          lastUsedAt: info.lastUsedAt,
          bestWeight: actualBest,
        };
        changed = true;
      }
    }

    if (!changed) {
      return existingMap;
    }

    localStorage.setItem(
      `${LOCAL_STORAGE_EXERCISES_KEY}_${userId}`,
      JSON.stringify(updatedMap)
    );

    if (isFirebaseConfigured && db && userId !== 'demo-user') {
      const docRef = doc(db, 'users', userId, 'meta', 'exercises');
      const sanitized = JSON.parse(JSON.stringify(updatedMap));
      setDoc(docRef, sanitized).catch((err) => {
        console.warn('Error reconciling exercise meta in Firestore:', err);
      });
    }

    return updatedMap;
  },
};
