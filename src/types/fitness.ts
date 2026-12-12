export type UnitSystem = 'metric' | 'imperial';

export type ThemeId =
  | 'arctic-slate'
  | 'forest-tempo'
  | 'midnight-obsidian'
  | 'copper-dawn'
  | 'carbon-gold';

export type NavTab = 'overview' | 'weight' | 'routines' | 'rewards';

export interface UserProfile {
  uid: string;
  displayName: string;
  dailyStepGoal: number;
  dailyCalorieGoal: number;
  dailyActiveMinutesGoal: number;
  heightCm: number;
  startingWeightKg: number;
  currentWeightKg: number;
  targetWeightKg: number;
  unitSystem: UnitSystem;
  activeThemeId: ThemeId;
  unlockedThemes: ThemeId[];
  unlockedBadges: string[];
  totalStepsAllTime: number;
  totalWorkoutsCompleted: number;
  currentStreakDays: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DailyLog {
  uid: string;
  dateKey: string; // YYYY-MM-DD
  steps: number;
  caloriesBurned: number;
  activeMinutes: number;
  waterGlasses: number;
  stepGoal: number;
  targetHit: boolean;
  completedWorkoutIds: string[];
  updatedAt?: unknown;
}

export interface WeightLog {
  id: string;
  uid: string;
  dateKey: string;
  weightKg: number;
  bmi: number;
  note: string;
  createdAt?: unknown;
}

export interface WorkoutLog {
  id: string;
  uid: string;
  routineId: string;
  routineTitle: string;
  durationMinutes: number;
  caloriesBurned: number;
  stepsAdded: number;
  dateKey: string;
  completedAt?: unknown;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  description: string;
  unlockRequirementLabel: string;
  isDark: boolean;
  swatches: {
    canvas: string;
    surface: string;
    accent: string;
    ink: string;
  };
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  criteriaLabel: string;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  glyph: 'stride' | 'target' | 'tenk' | 'flame' | 'streak' | 'scale' | 'drop' | 'circuit';
}

export type RoutineCategory = 'cardio' | 'hiit' | 'low-impact' | 'strength';

export interface RoutineStep {
  name: string;
  seconds: number;
  cue: string;
}

export interface ExerciseRoutine {
  id: string;
  title: string;
  category: RoutineCategory;
  durationMinutes: number;
  met: number; // Metabolic Equivalent of Task for accurate weight-based calorie burn
  estimatedSteps: number;
  intensity: 'Moderate' | 'High' | 'Vigorous';
  impactLevel: 'Low Impact' | 'Moderate Impact' | 'High Impact';
  imageUrl?: string;
  summary: string;
  idealFor: string;
  exercises: RoutineStep[];
}

export interface TailoredRoutineResult {
  routine: ExerciseRoutine;
  personalizedCalories: number;
  matchScore: number;
  matchReason: string;
  isTopPick: boolean;
}
