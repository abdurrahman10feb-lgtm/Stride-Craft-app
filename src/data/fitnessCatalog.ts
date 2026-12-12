import type {
  BadgeDefinition,
  DailyLog,
  ExerciseRoutine,
  TailoredRoutineResult,
  ThemeDefinition,
  ThemeId,
  UnitSystem,
  UserProfile,
  WeightLog,
  WorkoutLog,
} from '../types/fitness';

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_stride_trail_1797072089722.jpg';

export const THEMES: ThemeDefinition[] = [
  {
    id: 'arctic-slate',
    name: 'Arctic Slate',
    description: 'Crisp architectural studio canvas with deep cobalt focus accents.',
    unlockRequirementLabel: 'Unlocked by default',
    isDark: false,
    swatches: {
      canvas: '#f8fafc',
      surface: '#ffffff',
      accent: '#0284c7',
      ink: '#0f172a',
    },
  },
  {
    id: 'forest-tempo',
    name: 'Forest Tempo',
    description: 'Outdoor trail daylight palette with deep pine highlights.',
    unlockRequirementLabel: 'Reach 5,000 steps in a day or hit 1 daily target',
    isDark: false,
    swatches: {
      canvas: '#f5f7f5',
      surface: '#ffffff',
      accent: '#15803d',
      ink: '#14241b',
    },
  },
  {
    id: 'copper-dawn',
    name: 'Copper Dawn',
    description: 'Warm stone surfaces paired with burnt sienna intensity markers.',
    unlockRequirementLabel: 'Complete your first weight-loss exercise routine',
    isDark: false,
    swatches: {
      canvas: '#faf8f6',
      surface: '#ffffff',
      accent: '#c2410c',
      ink: '#1c1917',
    },
  },
  {
    id: 'midnight-obsidian',
    name: 'Midnight Obsidian',
    description: 'Low-glare dark performance dashboard with clear sky telemetry.',
    unlockRequirementLabel: 'Earn 2 virtual badges or log 10,000 total steps',
    isDark: true,
    swatches: {
      canvas: '#0b1120',
      surface: '#131c31',
      accent: '#38bdf8',
      ink: '#f8fafc',
    },
  },
  {
    id: 'carbon-gold',
    name: 'Carbon Gold',
    description: 'Championship track dark mode reserved for sustained milestones.',
    unlockRequirementLabel: 'Earn 4 virtual badges or lose 1.0 kg (2.2 lbs)',
    isDark: true,
    swatches: {
      canvas: '#111113',
      surface: '#1a1a1f',
      accent: '#eab308',
      ink: '#fafafa',
    },
  },
];

export const BADGES: BadgeDefinition[] = [
  {
    id: 'first-stride',
    title: 'First Stride',
    description: 'Logged at least 2,500 steps in a single day to ignite daily momentum.',
    criteriaLabel: '2,500+ daily steps',
    tier: 'bronze',
    glyph: 'stride',
  },
  {
    id: 'target-crusher',
    title: 'Target Crusher',
    description: 'Completed 100% of your daily step goal for the day.',
    criteriaLabel: 'Hit daily step goal',
    tier: 'silver',
    glyph: 'target',
  },
  {
    id: 'ten-k-club',
    title: 'Ten-K Club',
    description: 'Powered past 10,000 steps in a single calendar day.',
    criteriaLabel: '10,000+ daily steps',
    tier: 'gold',
    glyph: 'tenk',
  },
  {
    id: 'calorie-torch',
    title: 'Calorie Torch',
    description: 'Burned 500 or more active calories in a single day.',
    criteriaLabel: '500+ kcal burned in a day',
    tier: 'gold',
    glyph: 'flame',
  },
  {
    id: 'three-day-momentum',
    title: 'Three-Day Momentum',
    description: 'Reached your daily step target across 3 separate days.',
    criteriaLabel: '3 target days completed',
    tier: 'platinum',
    glyph: 'streak',
  },
  {
    id: 'scale-pioneer',
    title: 'Scale Pioneer',
    description: 'Recorded your weight and BMI baseline on the progress chart.',
    criteriaLabel: 'Log 2+ weight entries',
    tier: 'bronze',
    glyph: 'scale',
  },
  {
    id: 'first-kilo-shed',
    title: 'Milestone Drop',
    description: 'Reduced body weight by at least 1.0 kg (2.2 lbs) from starting weight.',
    criteriaLabel: '1.0 kg (2.2 lbs) lost',
    tier: 'platinum',
    glyph: 'drop',
  },
  {
    id: 'routine-finisher',
    title: 'Circuit Finisher',
    description: 'Completed 3 guided weight-loss exercise routines.',
    criteriaLabel: '3 routines completed',
    tier: 'silver',
    glyph: 'circuit',
  },
];

export const EXERCISE_ROUTINES: ExerciseRoutine[] = [
  {
    id: 'incline-fat-burn-walk',
    title: 'Brisk Incline Power Walk',
    category: 'low-impact',
    durationMinutes: 25,
    met: 5.5,
    estimatedSteps: 3200,
    intensity: 'Moderate',
    impactLevel: 'Low Impact',
    imageUrl: '/src/assets/images/routine_brisk_walk_1797072093302.jpg',
    summary: 'Sustained Zone 2 aerobic incline intervals engineered to tap fat stores without joint strain.',
    idealFor: 'Joint-friendly calorie burn and rapid daily step catch-up',
    exercises: [
      { name: 'Rhythmic Warm-Up Stride', seconds: 240, cue: 'Tall posture, relaxed shoulders, steady heel-to-toe roll.' },
      { name: 'Power Arm-Drive Walk', seconds: 420, cue: 'Pump elbows at 90 degrees to lift cadence to 125 spm.' },
      { name: 'Hill / Incline Push', seconds: 480, cue: 'Shorten stride slightly on incline and drive through glutes.' },
      { name: 'Steady Fat-Oxidation Cruise', seconds: 240, cue: 'Nasal breathing pace, maintain brisk arm swing.' },
      { name: 'Cool-Down Taper', seconds: 120, cue: 'Gradually slow pace and lengthen calf muscles.' },
    ],
  },
  {
    id: 'metabolic-hiit-ignite',
    title: 'Metabolic HIIT Calorie Burn',
    category: 'hiit',
    durationMinutes: 18,
    met: 8.8,
    estimatedSteps: 1950,
    intensity: 'Vigorous',
    impactLevel: 'High Impact',
    imageUrl: '/src/assets/images/routine_hiit_burn_1797072090282.jpg',
    summary: '40-on / 20-off bodyweight conditioning blocks that maximize post-exercise oxygen consumption.',
    idealFor: 'Breaking weight-loss plateaus and high calorie burn in under 20 minutes',
    exercises: [
      { name: 'Dynamic Joint Prep & March', seconds: 180, cue: 'High knees march and torso rotations to raise core temp.' },
      { name: 'Squat to Overhead Reach', seconds: 240, cue: '40s crisp reps / 20s rest across 4 rounds.' },
      { name: 'Mountain Climber Sprint', seconds: 240, cue: 'Brace core tightly, drive knees straight toward chest.' },
      { name: 'Alternating Reverse Lunges', seconds: 240, cue: 'Step back softly, keep front knee stacked over ankle.' },
      { name: 'Recovery Walk & Breath Reset', seconds: 180, cue: 'Slow pace around room until heart rate settles.' },
    ],
  },
  {
    id: 'kettlebell-core-circuit',
    title: 'Kettlebell & Core Torch',
    category: 'strength',
    durationMinutes: 24,
    met: 7.2,
    estimatedSteps: 1100,
    intensity: 'High',
    impactLevel: 'Low Impact',
    imageUrl: '/src/assets/images/routine_metabolic_core_1797072092835.jpg',
    summary: 'Compound posterior-chain swings and core stabilizers that preserve lean muscle while losing fat.',
    idealFor: 'Maintaining lean muscle mass during a calorie deficit',
    exercises: [
      { name: 'Hip Hinge & Goblet Warm-Up', seconds: 240, cue: 'Pack lats back and practice crisp hip snap.' },
      { name: 'Two-Hand Kettlebell Swings', seconds: 360, cue: '30s explosive hip hinge / 30s rest for 6 sets.' },
      { name: 'Goblet Squat Hold & Pulse', seconds: 300, cue: 'Keep chest proud and heels planted.' },
      { name: 'Dead Bug & Plank Shoulder Taps', seconds: 360, cue: 'Anti-rotation core control without hip sway.' },
      { name: 'Decompression Stretch', seconds: 180, cue: 'Child pose and hip flexor release.' },
    ],
  },
  {
    id: 'cadence-interval-run',
    title: 'Tempo Step & Jog Intervals',
    category: 'cardio',
    durationMinutes: 22,
    met: 8.0,
    estimatedSteps: 3600,
    intensity: 'High',
    impactLevel: 'Moderate Impact',
    summary: 'Alternating 2-minute brisk walks and 90-second light jogs to surge step counts and aerobic output.',
    idealFor: 'Closing large daily step deficits fast',
    exercises: [
      { name: 'Brisk Walk Primer', seconds: 240, cue: 'Gradually build cadence before first jog interval.' },
      { name: 'Run-Walk Surge Blocks', seconds: 720, cue: '90s light jog followed by 120s brisk walk x 3.5.' },
      { name: 'Negative-Split Stride', seconds: 240, cue: 'Hold quickest comfortable walk-jog rhythm.' },
      { name: 'Easy Recovery Walk', seconds: 120, cue: 'Drop heart rate smoothly before stopping.' },
    ],
  },
  {
    id: 'zero-impact-step-sculpt',
    title: 'Low-Impact Indoor Step Circuit',
    category: 'low-impact',
    durationMinutes: 20,
    met: 4.8,
    estimatedSteps: 2600,
    intensity: 'Moderate',
    impactLevel: 'Low Impact',
    summary: 'Zero-jumping indoor stepping patterns combined with shadow boxing and standing core twists.',
    idealFor: 'Rainy days, evening step top-ups, and knee-safe fat loss',
    exercises: [
      { name: 'March & Arm Circles', seconds: 240, cue: 'Steady 115 spm indoor step rhythm.' },
      { name: 'Side-Step & Jab Combo', seconds: 360, cue: 'Lateral step-touch with crisp alternating punches.' },
      { name: 'Standing Knee-to-Elbow Drive', seconds: 360, cue: 'Engage obliques as knee lifts to waist height.' },
      { name: 'Cool-Down Step & Stretch', seconds: 240, cue: 'Slow march and deep diaphragmatic exhales.' },
    ],
  },
  {
    id: 'morning-fasted-activate',
    title: '12-Minute Metabolic Wakeup',
    category: 'strength',
    durationMinutes: 12,
    met: 6.2,
    estimatedSteps: 950,
    intensity: 'Moderate',
    impactLevel: 'Low Impact',
    summary: 'Compact morning bodyweight flow to elevate resting energy expenditure before breakfast.',
    idealFor: 'Busy mornings when consistency matters most',
    exercises: [
      { name: 'Inchworm to World Greatest Stretch', seconds: 180, cue: 'Open thoracic spine and hips slowly.' },
      { name: 'Tempo Bodyweight Squats', seconds: 180, cue: '3 seconds down, drive up cleanly.' },
      { name: 'Incline Push-Ups & Plank', seconds: 180, cue: 'Full-body tension from heels to crown.' },
      { name: 'Brisk Finisher March', seconds: 180, cue: 'Quick upright steps to finish energized.' },
    ],
  },
];

export function getDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getRecentDateKeys(days = 7): string[] {
  const result: string[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    result.push(getDateKey(d));
  }
  return result;
}

export function calculateBMI(weightKg: number, heightCm: number): number {
  if (!heightCm || heightCm <= 0) return 0;
  const heightM = heightCm / 100;
  return Number((weightKg / (heightM * heightM)).toFixed(1));
}

export function getBMICategory(bmi: number): {
  label: 'Underweight' | 'Healthy Weight' | 'Overweight' | 'Obesity Class';
  tone: 'warning' | 'success' | 'danger';
  guidance: string;
} {
  if (bmi < 18.5) {
    return {
      label: 'Underweight',
      tone: 'warning',
      guidance: 'Focus on lean strength training and adequate daily protein.',
    };
  }
  if (bmi < 25) {
    return {
      label: 'Healthy Weight',
      tone: 'success',
      guidance: 'Maintain steady step volume and metabolic strength sessions.',
    };
  }
  if (bmi < 30) {
    return {
      label: 'Overweight',
      tone: 'warning',
      guidance: 'Blend brisk Zone 2 incline walks with 2–3 weekly strength circuits.',
    };
  }
  return {
    label: 'Obesity Class',
    tone: 'danger',
    guidance: 'Prioritize low-impact joint-friendly stepping and steady caloric expenditure.',
  };
}

export function getHealthyWeightRangeKg(heightCm: number): { minKg: number; maxKg: number } {
  const heightM = heightCm / 100;
  return {
    minKg: Number((18.5 * heightM * heightM).toFixed(1)),
    maxKg: Number((24.9 * heightM * heightM).toFixed(1)),
  };
}

export function kgToLbs(kg: number): number {
  return Number((kg * 2.20462).toFixed(1));
}

export function lbsToKg(lbs: number): number {
  return Number((lbs / 2.20462).toFixed(1));
}

export function formatWeightValue(weightKg: number, unit: UnitSystem): string {
  if (unit === 'imperial') {
    return `${kgToLbs(weightKg).toFixed(1)} lbs`;
  }
  return `${weightKg.toFixed(1)} kg`;
}

export function formatShortWeight(weightKg: number, unit: UnitSystem): number {
  return unit === 'imperial' ? kgToLbs(weightKg) : Number(weightKg.toFixed(1));
}

export function stepsToDistance(steps: number, unit: UnitSystem): string {
  const km = steps * 0.00076;
  if (unit === 'imperial') {
    return `${(km * 0.621371).toFixed(2)} mi`;
  }
  return `${km.toFixed(2)} km`;
}

export function estimateCaloriesFromSteps(steps: number, weightKg: number): number {
  // ~0.04 kcal per step scaled gently by body weight vs 70kg reference
  const weightFactor = Math.max(0.65, Math.min(1.8, weightKg / 70));
  return Math.round(steps * 0.042 * weightFactor);
}

export function calculateRoutineCalories(
  met: number,
  weightKg: number,
  durationMinutes: number
): number {
  // Standard ACSM calorie formula: MET * weightKg * (duration / 60)
  return Math.round(met * weightKg * (durationMinutes / 60));
}

export function tailorRoutinesForProgress(
  profile: UserProfile,
  todayLog: DailyLog
): TailoredRoutineResult[] {
  const bmi = calculateBMI(profile.currentWeightKg, profile.heightCm);
  const remainingSteps = Math.max(0, profile.dailyStepGoal - todayLog.steps);
  const remainingCalories = Math.max(0, profile.dailyCalorieGoal - todayLog.caloriesBurned);
  const weightToLose = Math.max(0, profile.currentWeightKg - profile.targetWeightKg);
  const completedTodaySet = new Set(todayLog.completedWorkoutIds || []);

  const scored = EXERCISE_ROUTINES.map((routine) => {
    const personalizedCalories = calculateRoutineCalories(
      routine.met,
      profile.currentWeightKg,
      routine.durationMinutes
    );

    let score = 50;
    const reasons: string[] = [];

    // 1. BMI & impact safety tailoring
    if (bmi >= 29) {
      if (routine.impactLevel === 'Low Impact') {
        score += 24;
        reasons.push('Joint-friendly burn calibrated for your current BMI');
      } else if (routine.impactLevel === 'High Impact') {
        score -= 12;
      }
    } else if (bmi >= 25) {
      if (routine.category === 'low-impact' || routine.category === 'strength') {
        score += 14;
      } else if (routine.category === 'hiit') {
        score += 12;
      }
    } else {
      // Closer to goal / plateau push
      if (routine.category === 'hiit' || routine.category === 'strength') {
        score += 18;
        reasons.push('High-EPOC burn to sharpen definition near goal weight');
      }
    }

    // 2. Remaining daily step deficit tailoring
    if (remainingSteps > 2000 && routine.estimatedSteps >= 2500) {
      score += 22;
      reasons.push(`Adds ~${routine.estimatedSteps.toLocaleString()} steps toward today's gap`);
    } else if (remainingSteps > 0 && remainingSteps <= 1500 && routine.durationMinutes <= 20) {
      score += 14;
      reasons.push('Compact finisher to close today’s step target');
    }

    // 3. Remaining daily calorie burn tailoring
    if (remainingCalories > 180 && personalizedCalories >= 200) {
      score += 18;
      if (reasons.length === 0) {
        reasons.push(`Burns ${personalizedCalories} kcal to help hit your ${profile.dailyCalorieGoal} kcal target`);
      }
    } else if (remainingCalories <= 120 && routine.durationMinutes <= 15) {
      score += 12;
    }

    // 4. Weight-loss magnitude tailoring
    if (weightToLose >= 5 && (routine.category === 'low-impact' || routine.category === 'cardio')) {
      score += 10;
    } else if (weightToLose > 0 && weightToLose < 3 && routine.category === 'hiit') {
      score += 10;
    }

    // 5. Avoid recommending already completed routines today at the very top
    if (completedTodaySet.has(routine.id)) {
      score -= 18;
    }

    const fallbackReason =
      reasons[0] ||
      `Personalized ${personalizedCalories} kcal burn at ${formatShortWeight(profile.currentWeightKg, profile.unitSystem)} ${profile.unitSystem === 'imperial' ? 'lbs' : 'kg'}`;

    return {
      routine,
      personalizedCalories,
      matchScore: Math.max(0, Math.min(100, score)),
      matchReason: fallbackReason,
      isTopPick: false,
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore);
  if (scored.length > 0) {
    scored[0].isTopPick = true;
  }
  return scored;
}

export function evaluateRewardUnlocks(params: {
  profile: UserProfile;
  dailyLogs: DailyLog[];
  weightLogs: WeightLog[];
  workoutLogs: WorkoutLog[];
}): {
  unlockedBadges: string[];
  unlockedThemes: ThemeId[];
  newlyEarnedBadgeIds: string[];
  newlyUnlockedThemeIds: ThemeId[];
} {
  const { profile, dailyLogs, weightLogs, workoutLogs } = params;

  const badgeSet = new Set(profile.unlockedBadges);
  const themeSet = new Set<ThemeId>(
    profile.unlockedThemes.length > 0 ? profile.unlockedThemes : ['arctic-slate']
  );

  const maxDailySteps = dailyLogs.reduce((max, log) => Math.max(max, log.steps), 0);
  const maxDailyCalories = dailyLogs.reduce((max, log) => Math.max(max, log.caloriesBurned), 0);
  const targetDaysCount = dailyLogs.filter((log) => log.targetHit || log.steps >= log.stepGoal).length;
  const totalWorkouts = Math.max(profile.totalWorkoutsCompleted, workoutLogs.length);
  const totalSteps = Math.max(
    profile.totalStepsAllTime,
    dailyLogs.reduce((sum, l) => sum + l.steps, 0)
  );
  const weightLostKg = profile.startingWeightKg - profile.currentWeightKg;

  const earnedCandidates: string[] = [];
  if (maxDailySteps >= 2500) earnedCandidates.push('first-stride');
  if (targetDaysCount >= 1) earnedCandidates.push('target-crusher');
  if (maxDailySteps >= 10000) earnedCandidates.push('ten-k-club');
  if (maxDailyCalories >= 500) earnedCandidates.push('calorie-torch');
  if (targetDaysCount >= 3 || profile.currentStreakDays >= 3) earnedCandidates.push('three-day-momentum');
  if (weightLogs.length >= 2) earnedCandidates.push('scale-pioneer');
  if (weightLostKg >= 1.0) earnedCandidates.push('first-kilo-shed');
  if (totalWorkouts >= 3) earnedCandidates.push('routine-finisher');

  const newlyEarnedBadgeIds: string[] = [];
  for (const id of earnedCandidates) {
    if (!badgeSet.has(id)) {
      badgeSet.add(id);
      newlyEarnedBadgeIds.push(id);
    }
  }

  const themeCandidates: ThemeId[] = ['arctic-slate'];
  if (maxDailySteps >= 5000 || targetDaysCount >= 1) {
    themeCandidates.push('forest-tempo');
  }
  if (totalWorkouts >= 1) {
    themeCandidates.push('copper-dawn');
  }
  if (badgeSet.size >= 2 || totalSteps >= 10000) {
    themeCandidates.push('midnight-obsidian');
  }
  if (badgeSet.size >= 4 || weightLostKg >= 1.0) {
    themeCandidates.push('carbon-gold');
  }

  const newlyUnlockedThemeIds: ThemeId[] = [];
  for (const t of themeCandidates) {
    if (!themeSet.has(t)) {
      themeSet.add(t);
      newlyUnlockedThemeIds.push(t);
    }
  }

  return {
    unlockedBadges: Array.from(badgeSet).slice(0, 24),
    unlockedThemes: Array.from(themeSet).slice(0, 10),
    newlyEarnedBadgeIds,
    newlyUnlockedThemeIds,
  };
}

export function createStarterDemoState(): {
  profile: UserProfile;
  dailyLogs: DailyLog[];
  weightLogs: WeightLog[];
  workoutLogs: WorkoutLog[];
} {
  const recentKeys = getRecentDateKeys(7);
  const todayKey = recentKeys[recentKeys.length - 1];

  const sampleSteps = [6420, 8450, 9120, 7300, 10480, 8190, 5640];
  const dailyLogs: DailyLog[] = recentKeys.map((dateKey, idx) => {
    const steps = sampleSteps[idx] ?? 5000;
    const stepGoal = 8000;
    const cals = estimateCaloriesFromSteps(steps, 81.4) + (idx % 2 === 0 ? 180 : 0);
    return {
      uid: 'guest-preview',
      dateKey,
      steps,
      caloriesBurned: cals,
      activeMinutes: Math.round(steps / 110),
      waterGlasses: idx === 6 ? 5 : 7,
      stepGoal,
      targetHit: steps >= stepGoal,
      completedWorkoutIds: idx === 4 ? ['incline-fat-burn-walk'] : [],
    };
  });

  // Weight progression over 21 days showing steady healthy loss
  const today = new Date();
  const weightPoints: Array<{ daysAgo: number; weightKg: number; note: string }> = [
    { daysAgo: 21, weightKg: 83.2, note: 'Baseline morning weigh-in' },
    { daysAgo: 17, weightKg: 82.8, note: 'Started daily 8k step target' },
    { daysAgo: 14, weightKg: 82.4, note: 'Added 3 incline walks' },
    { daysAgo: 10, weightKg: 82.1, note: 'Consistent hydration & steps' },
    { daysAgo: 6, weightKg: 81.8, note: 'First 10k step day' },
    { daysAgo: 3, weightKg: 81.6, note: 'Kettlebell & core session' },
    { daysAgo: 0, weightKg: 81.4, note: 'Steady weekly downward trend' },
  ];

  const heightCm = 175;
  const weightLogs: WeightLog[] = weightPoints.map((pt, idx) => {
    const d = new Date(today);
    d.setDate(today.getDate() - pt.daysAgo);
    return {
      id: `demo-w-${idx}`,
      uid: 'guest-preview',
      dateKey: getDateKey(d),
      weightKg: pt.weightKg,
      bmi: calculateBMI(pt.weightKg, heightCm),
      note: pt.note,
    };
  });

  const workoutLogs: WorkoutLog[] = [
    {
      id: 'demo-wk-1',
      uid: 'guest-preview',
      routineId: 'incline-fat-burn-walk',
      routineTitle: 'Brisk Incline Power Walk',
      durationMinutes: 25,
      caloriesBurned: calculateRoutineCalories(5.5, 81.4, 25),
      stepsAdded: 3200,
      dateKey: recentKeys[4] || todayKey,
    },
  ];

  const baseProfile: UserProfile = {
    uid: 'guest-preview',
    displayName: 'Preview Athlete',
    dailyStepGoal: 8000,
    dailyCalorieGoal: 450,
    dailyActiveMinutesGoal: 45,
    heightCm,
    startingWeightKg: 83.2,
    currentWeightKg: 81.4,
    targetWeightKg: 75.0,
    unitSystem: 'metric',
    activeThemeId: 'arctic-slate',
    unlockedThemes: ['arctic-slate', 'forest-tempo', 'copper-dawn'],
    unlockedBadges: ['first-stride', 'target-crusher', 'ten-k-club', 'scale-pioneer', 'first-kilo-shed'],
    totalStepsAllTime: sampleSteps.reduce((a, b) => a + b, 0),
    totalWorkoutsCompleted: 1,
    currentStreakDays: 3,
  };

  const unlocks = evaluateRewardUnlocks({
    profile: baseProfile,
    dailyLogs,
    weightLogs,
    workoutLogs,
  });

  return {
    profile: {
      ...baseProfile,
      unlockedBadges: unlocks.unlockedBadges,
      unlockedThemes: unlocks.unlockedThemes,
    },
    dailyLogs,
    weightLogs,
    workoutLogs,
  };
}
