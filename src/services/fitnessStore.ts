import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  calculateBMI,
  getDateKey,
  getRecentDateKeys,
} from '../data/fitnessCatalog';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  DailyLog,
  ThemeId,
  UnitSystem,
  UserProfile,
  WeightLog,
  WorkoutLog,
} from '../types/fitness';

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function sanitizeId(raw: string, fallback = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : fallback;
}

export async function loadOrCreateUserProfile(
  uid: string,
  displayName: string
): Promise<UserProfile> {
  const safeUid = sanitizeId(uid, 'user');
  const userRef = doc(db, 'users', safeUid);
  const path = `users/${safeUid}`;

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      return {
        ...data,
        uid: safeUid,
      };
    }

    const cleanName = (displayName || 'Athlete').trim().slice(0, 80) || 'Athlete';
    const initialProfile: UserProfile = {
      uid: safeUid,
      displayName: cleanName,
      dailyStepGoal: 8000,
      dailyCalorieGoal: 450,
      dailyActiveMinutesGoal: 45,
      heightCm: 175,
      startingWeightKg: 80.0,
      currentWeightKg: 80.0,
      targetWeightKg: 74.0,
      unitSystem: 'metric',
      activeThemeId: 'arctic-slate',
      unlockedThemes: ['arctic-slate'],
      unlockedBadges: [],
      totalStepsAllTime: 0,
      totalWorkoutsCompleted: 0,
      currentStreakDays: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, initialProfile);

    // Seed initial today log and baseline weight entry cleanly
    const todayKey = getDateKey();
    await upsertDailyLog(safeUid, {
      uid: safeUid,
      dateKey: todayKey,
      steps: 0,
      caloriesBurned: 0,
      activeMinutes: 0,
      waterGlasses: 0,
      stepGoal: initialProfile.dailyStepGoal,
      targetHit: false,
      completedWorkoutIds: [],
    });

    await addWeightLogEntry(safeUid, {
      dateKey: todayKey,
      weightKg: initialProfile.currentWeightKg,
      heightCm: initialProfile.heightCm,
      note: 'Starting weight baseline',
    });

    return initialProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserFitnessData(uid: string): Promise<{
  dailyLogs: DailyLog[];
  weightLogs: WeightLog[];
  workoutLogs: WorkoutLog[];
}> {
  const safeUid = sanitizeId(uid, 'user');

  let dailyLogs: DailyLog[] = [];
  let weightLogs: WeightLog[] = [];
  let workoutLogs: WorkoutLog[] = [];

  try {
    const dailyQ = query(
      collection(db, 'users', safeUid, 'dailyLogs'),
      where('uid', '==', safeUid),
      orderBy('dateKey', 'desc'),
      limit(30)
    );
    const snap = await getDocs(dailyQ);
    dailyLogs = snap.docs.map((d) => d.data() as DailyLog);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${safeUid}/dailyLogs`);
  }

  try {
    const weightQ = query(
      collection(db, 'users', safeUid, 'weightLogs'),
      where('uid', '==', safeUid),
      orderBy('dateKey', 'asc'),
      limit(120)
    );
    const snap = await getDocs(weightQ);
    weightLogs = snap.docs.map((d) => ({
      ...(d.data() as Omit<WeightLog, 'id'>),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${safeUid}/weightLogs`);
  }

  try {
    const workoutQ = query(
      collection(db, 'users', safeUid, 'workoutLogs'),
      where('uid', '==', safeUid),
      orderBy('completedAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(workoutQ);
    workoutLogs = snap.docs.map((d) => ({
      ...(d.data() as Omit<WorkoutLog, 'id'>),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${safeUid}/workoutLogs`);
  }

  // Ensure the last 7 days exist in memory for date selector UI
  const recentKeys = getRecentDateKeys(7);
  const byKey = new Map(dailyLogs.map((l) => [l.dateKey, l]));
  for (const key of recentKeys) {
    if (!byKey.has(key)) {
      byKey.set(key, {
        uid: safeUid,
        dateKey: key,
        steps: 0,
        caloriesBurned: 0,
        activeMinutes: 0,
        waterGlasses: 0,
        stepGoal: 8000,
        targetHit: false,
        completedWorkoutIds: [],
      });
    }
  }

  const mergedDaily = Array.from(byKey.values()).sort((a, b) =>
    a.dateKey.localeCompare(b.dateKey)
  );

  return {
    dailyLogs: mergedDaily,
    weightLogs,
    workoutLogs,
  };
}

export async function updateProfileTargetsAndBody(
  uid: string,
  updates: {
    displayName: string;
    dailyStepGoal: number;
    dailyCalorieGoal: number;
    dailyActiveMinutesGoal: number;
    heightCm: number;
    startingWeightKg: number;
    currentWeightKg: number;
    targetWeightKg: number;
    unitSystem: UnitSystem;
  }
): Promise<void> {
  const safeUid = sanitizeId(uid, 'user');
  const userRef = doc(db, 'users', safeUid);
  const path = `users/${safeUid}`;

  try {
    await updateDoc(userRef, {
      displayName: updates.displayName.trim().slice(0, 80) || 'Athlete',
      dailyStepGoal: Math.round(clamp(updates.dailyStepGoal, 1000, 100000)),
      dailyCalorieGoal: Math.round(clamp(updates.dailyCalorieGoal, 100, 10000)),
      dailyActiveMinutesGoal: Math.round(clamp(updates.dailyActiveMinutesGoal, 5, 600)),
      heightCm: Number(clamp(updates.heightCm, 100, 250).toFixed(1)),
      startingWeightKg: Number(clamp(updates.startingWeightKg, 25, 350).toFixed(1)),
      currentWeightKg: Number(clamp(updates.currentWeightKg, 25, 350).toFixed(1)),
      targetWeightKg: Number(clamp(updates.targetWeightKg, 25, 350).toFixed(1)),
      unitSystem: updates.unitSystem,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateProfileProgressAndRewards(
  uid: string,
  updates: {
    activeThemeId: ThemeId;
    unlockedThemes: ThemeId[];
    unlockedBadges: string[];
    totalStepsAllTime: number;
    totalWorkoutsCompleted: number;
    currentStreakDays: number;
    currentWeightKg: number;
  }
): Promise<void> {
  const safeUid = sanitizeId(uid, 'user');
  const userRef = doc(db, 'users', safeUid);
  const path = `users/${safeUid}`;

  try {
    await updateDoc(userRef, {
      activeThemeId: updates.activeThemeId,
      unlockedThemes: updates.unlockedThemes.slice(0, 10),
      unlockedBadges: updates.unlockedBadges.slice(0, 24),
      totalStepsAllTime: Math.round(clamp(updates.totalStepsAllTime, 0, 100000000)),
      totalWorkoutsCompleted: Math.round(clamp(updates.totalWorkoutsCompleted, 0, 100000)),
      currentStreakDays: Math.round(clamp(updates.currentStreakDays, 0, 10000)),
      currentWeightKg: Number(clamp(updates.currentWeightKg, 25, 350).toFixed(1)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upsertDailyLog(uid: string, log: DailyLog): Promise<void> {
  const safeUid = sanitizeId(uid, 'user');
  const dateKey = log.dateKey.slice(0, 10);
  const logRef = doc(db, 'users', safeUid, 'dailyLogs', dateKey);
  const path = `users/${safeUid}/dailyLogs/${dateKey}`;

  const payload = {
    uid: safeUid,
    dateKey,
    steps: Math.round(clamp(log.steps, 0, 200000)),
    caloriesBurned: Math.round(clamp(log.caloriesBurned, 0, 20000)),
    activeMinutes: Math.round(clamp(log.activeMinutes, 0, 1440)),
    waterGlasses: Math.round(clamp(log.waterGlasses, 0, 30)),
    stepGoal: Math.round(clamp(log.stepGoal, 1000, 100000)),
    targetHit: Boolean(log.targetHit),
    completedWorkoutIds: (log.completedWorkoutIds || []).slice(0, 20).map((id) => sanitizeId(id)),
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(logRef);
    if (existingSnap.exists()) {
      await updateDoc(logRef, {
        steps: payload.steps,
        caloriesBurned: payload.caloriesBurned,
        activeMinutes: payload.activeMinutes,
        waterGlasses: payload.waterGlasses,
        stepGoal: payload.stepGoal,
        targetHit: payload.targetHit,
        completedWorkoutIds: payload.completedWorkoutIds,
        updatedAt: payload.updatedAt,
      });
    } else {
      await setDoc(logRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addWeightLogEntry(
  uid: string,
  params: {
    dateKey: string;
    weightKg: number;
    heightCm: number;
    note: string;
  }
): Promise<WeightLog> {
  const safeUid = sanitizeId(uid, 'user');
  const logId = `w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const logRef = doc(db, 'users', safeUid, 'weightLogs', logId);
  const path = `users/${safeUid}/weightLogs/${logId}`;

  const cleanWeight = Number(clamp(params.weightKg, 25, 350).toFixed(1));
  const bmi = Number(clamp(calculateBMI(cleanWeight, params.heightCm), 5, 100).toFixed(1));
  const cleanNote = params.note.trim().slice(0, 160);

  const payload = {
    uid: safeUid,
    dateKey: params.dateKey.slice(0, 10),
    weightKg: cleanWeight,
    bmi,
    note: cleanNote,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(logRef, payload);
    return {
      id: logId,
      uid: safeUid,
      dateKey: payload.dateKey,
      weightKg: cleanWeight,
      bmi,
      note: cleanNote,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteWeightLogEntry(uid: string, logId: string): Promise<void> {
  const safeUid = sanitizeId(uid, 'user');
  const safeLogId = sanitizeId(logId);
  const logRef = doc(db, 'users', safeUid, 'weightLogs', safeLogId);
  const path = `users/${safeUid}/weightLogs/${safeLogId}`;

  try {
    await deleteDoc(logRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addWorkoutLogEntry(
  uid: string,
  params: {
    routineId: string;
    routineTitle: string;
    durationMinutes: number;
    caloriesBurned: number;
    stepsAdded: number;
    dateKey: string;
  }
): Promise<WorkoutLog> {
  const safeUid = sanitizeId(uid, 'user');
  const logId = `wk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const logRef = doc(db, 'users', safeUid, 'workoutLogs', logId);
  const path = `users/${safeUid}/workoutLogs/${logId}`;

  const payload = {
    uid: safeUid,
    routineId: sanitizeId(params.routineId),
    routineTitle: params.routineTitle.trim().slice(0, 100) || 'Exercise Routine',
    durationMinutes: Math.round(clamp(params.durationMinutes, 1, 360)),
    caloriesBurned: Math.round(clamp(params.caloriesBurned, 1, 5000)),
    stepsAdded: Math.round(clamp(params.stepsAdded, 0, 50000)),
    dateKey: params.dateKey.slice(0, 10),
    completedAt: serverTimestamp(),
  };

  try {
    await setDoc(logRef, payload);
    return {
      id: logId,
      uid: safeUid,
      routineId: payload.routineId,
      routineTitle: payload.routineTitle,
      durationMinutes: payload.durationMinutes,
      caloriesBurned: payload.caloriesBurned,
      stepsAdded: payload.stepsAdded,
      dateKey: payload.dateKey,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
