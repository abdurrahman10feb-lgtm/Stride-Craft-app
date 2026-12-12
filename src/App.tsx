import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Award, Dumbbell, Footprints, LogIn, LogOut, Scale, X } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GoalsModal } from './components/GoalsModal';
import { RewardsGallery } from './components/RewardsGallery';
import { RoutinesView } from './components/RoutinesView';
import { StepCounterDashboard } from './components/StepCounterDashboard';
import { WeightProgressDashboard } from './components/WeightProgressDashboard';
import {
  BADGES,
  THEMES,
  calculateBMI,
  createStarterDemoState,
  estimateCaloriesFromSteps,
  evaluateRewardUnlocks,
  getDateKey,
} from './data/fitnessCatalog';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase';
import {
  addWeightLogEntry,
  addWorkoutLogEntry,
  deleteWeightLogEntry,
  fetchUserFitnessData,
  loadOrCreateUserProfile,
  updateProfileProgressAndRewards,
  updateProfileTargetsAndBody,
  upsertDailyLog,
} from './services/fitnessStore';
import type {
  DailyLog,
  ExerciseRoutine,
  NavTab,
  ThemeId,
  UnitSystem,
  UserProfile,
  WeightLog,
  WorkoutLog,
} from './types/fitness';

interface RewardToast {
  title: string;
  subtitle: string;
}

function StrideCraftApp() {
  const starter = useMemo(() => createStarterDemoState(), []);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [syncingAuth, setSyncingAuth] = useState(false);

  const [profile, setProfile] = useState<UserProfile>(starter.profile);
  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>(starter.dailyLogs);
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>(starter.weightLogs);
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLog[]>(starter.workoutLogs);

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(getDateKey());
  const [goalsModalOpen, setGoalsModalOpen] = useState(false);
  const [activeRoutine, setActiveRoutine] = useState<ExerciseRoutine | null>(null);
  const [rewardToast, setRewardToast] = useState<RewardToast | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Sync active theme attribute to root HTML element for seamless palette switching
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', profile.activeThemeId);
  }, [profile.activeThemeId]);

  // Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setAuthReady(true);
        return;
      }

      setSyncingAuth(true);
      try {
        const loadedProfile = await loadOrCreateUserProfile(
          nextUser.uid,
          nextUser.displayName || nextUser.email?.split('@')[0] || 'Athlete'
        );
        const loadedData = await fetchUserFitnessData(nextUser.uid);
        setProfile(loadedProfile);
        setDailyLogs(loadedData.dailyLogs);
        setWeightLogs(loadedData.weightLogs);
        setWorkoutLogs(loadedData.workoutLogs);
      } catch (err) {
        console.error('Failed to load Firestore fitness data:', err);
        setAuthError('Could not load saved cloud progress. Please try signing in again.');
      } finally {
        setSyncingAuth(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Unable to complete Google sign-in right now.');
      }
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    const freshDemo = createStarterDemoState();
    setProfile(freshDemo.profile);
    setDailyLogs(freshDemo.dailyLogs);
    setWeightLogs(freshDemo.weightLogs);
    setWorkoutLogs(freshDemo.workoutLogs);
    setSelectedDateKey(getDateKey());
  };

  const todayKey = getDateKey();
  const todayLog =
    dailyLogs.find((l) => l.dateKey === todayKey) ||
    ({
      uid: profile.uid,
      dateKey: todayKey,
      steps: 0,
      caloriesBurned: 0,
      activeMinutes: 0,
      waterGlasses: 0,
      stepGoal: profile.dailyStepGoal,
      targetHit: false,
      completedWorkoutIds: [],
    } satisfies DailyLog);

  // Shared helper: re-evaluate badges & unlockable themes after any milestone mutation
  const syncRewardsAndTotals = async (params: {
    nextProfile: UserProfile;
    nextDailyLogs: DailyLog[];
    nextWeightLogs: WeightLog[];
    nextWorkoutLogs: WorkoutLog[];
    justHitTarget?: boolean;
  }) => {
    const { nextProfile, nextDailyLogs, nextWeightLogs, nextWorkoutLogs, justHitTarget } = params;

    const targetDaysCount = nextDailyLogs.filter(
      (l) => l.targetHit || l.steps >= l.stepGoal
    ).length;

    const evaluated = evaluateRewardUnlocks({
      profile: {
        ...nextProfile,
        currentStreakDays: Math.max(nextProfile.currentStreakDays, targetDaysCount),
      },
      dailyLogs: nextDailyLogs,
      weightLogs: nextWeightLogs,
      workoutLogs: nextWorkoutLogs,
    });

    const finalizedProfile: UserProfile = {
      ...nextProfile,
      currentStreakDays: Math.max(nextProfile.currentStreakDays, targetDaysCount),
      unlockedBadges: evaluated.unlockedBadges,
      unlockedThemes: evaluated.unlockedThemes,
    };

    setProfile(finalizedProfile);

    if (evaluated.newlyEarnedBadgeIds.length > 0 || evaluated.newlyUnlockedThemeIds.length > 0) {
      const firstBadge = BADGES.find((b) => b.id === evaluated.newlyEarnedBadgeIds[0]);
      const firstTheme = THEMES.find((t) => t.id === evaluated.newlyUnlockedThemeIds[0]);
      if (firstBadge && firstTheme) {
        setRewardToast({
          title: `Unlocked ${firstBadge.title} & ${firstTheme.name}`,
          subtitle: 'New virtual badge and theme added to your Rewards gallery.',
        });
      } else if (firstBadge) {
        setRewardToast({
          title: `Virtual Badge Earned: ${firstBadge.title}`,
          subtitle: firstBadge.description,
        });
      } else if (firstTheme) {
        setRewardToast({
          title: `Theme Unlocked: ${firstTheme.name}`,
          subtitle: 'Visit Rewards to activate your new visual theme.',
        });
      }
    } else if (justHitTarget) {
      setRewardToast({
        title: 'Daily Step Target Hit',
        subtitle: `You reached ${finalizedProfile.dailyStepGoal.toLocaleString()} steps today.`,
      });
    }

    if (user) {
      await updateProfileProgressAndRewards(user.uid, {
        activeThemeId: finalizedProfile.activeThemeId,
        unlockedThemes: finalizedProfile.unlockedThemes,
        unlockedBadges: finalizedProfile.unlockedBadges,
        totalStepsAllTime: finalizedProfile.totalStepsAllTime,
        totalWorkoutsCompleted: finalizedProfile.totalWorkoutsCompleted,
        currentStreakDays: finalizedProfile.currentStreakDays,
        currentWeightKg: finalizedProfile.currentWeightKg,
      });
    }
  };

  const handleAddSteps = async (dateKey: string, deltaSteps: number, extraMinutes?: number) => {
    const existing = dailyLogs.find((l) => l.dateKey === dateKey) || {
      uid: profile.uid,
      dateKey,
      steps: 0,
      caloriesBurned: 0,
      activeMinutes: 0,
      waterGlasses: 0,
      stepGoal: profile.dailyStepGoal,
      targetHit: false,
      completedWorkoutIds: [],
    };

    const nextSteps = Math.min(200000, existing.steps + deltaSteps);
    const stepCals = estimateCaloriesFromSteps(deltaSteps, profile.currentWeightKg);
    const addedMins = extraMinutes ?? Math.max(1, Math.round(deltaSteps / 115));
    const wasTargetHit = existing.targetHit || existing.steps >= existing.stepGoal;
    const isNowTargetHit = nextSteps >= existing.stepGoal;

    const updatedLog: DailyLog = {
      ...existing,
      steps: nextSteps,
      caloriesBurned: existing.caloriesBurned + stepCals,
      activeMinutes: existing.activeMinutes + addedMins,
      targetHit: isNowTargetHit,
    };

    const nextDailyLogs = dailyLogs.some((l) => l.dateKey === dateKey)
      ? dailyLogs.map((l) => (l.dateKey === dateKey ? updatedLog : l))
      : [...dailyLogs, updatedLog].sort((a, b) => a.dateKey.localeCompare(b.dateKey));

    setDailyLogs(nextDailyLogs);

    if (user) {
      await upsertDailyLog(user.uid, updatedLog);
    }

    const nextProfile: UserProfile = {
      ...profile,
      totalStepsAllTime: profile.totalStepsAllTime + deltaSteps,
    };

    await syncRewardsAndTotals({
      nextProfile,
      nextDailyLogs,
      nextWeightLogs: weightLogs,
      nextWorkoutLogs: workoutLogs,
      justHitTarget: !wasTargetHit && isNowTargetHit,
    });
  };

  const handleResetDaySteps = async (dateKey: string) => {
    const existing = dailyLogs.find((l) => l.dateKey === dateKey);
    if (!existing) return;

    const updatedLog: DailyLog = {
      ...existing,
      steps: 0,
      caloriesBurned: 0,
      activeMinutes: 0,
      targetHit: false,
    };

    const nextDailyLogs = dailyLogs.map((l) => (l.dateKey === dateKey ? updatedLog : l));
    setDailyLogs(nextDailyLogs);

    const nextTotalSteps = Math.max(0, profile.totalStepsAllTime - existing.steps);
    const nextProfile: UserProfile = {
      ...profile,
      totalStepsAllTime: nextTotalSteps,
    };
    setProfile(nextProfile);

    if (user) {
      await upsertDailyLog(user.uid, updatedLog);
      await updateProfileProgressAndRewards(user.uid, {
        activeThemeId: nextProfile.activeThemeId,
        unlockedThemes: nextProfile.unlockedThemes,
        unlockedBadges: nextProfile.unlockedBadges,
        totalStepsAllTime: nextProfile.totalStepsAllTime,
        totalWorkoutsCompleted: nextProfile.totalWorkoutsCompleted,
        currentStreakDays: nextProfile.currentStreakDays,
        currentWeightKg: nextProfile.currentWeightKg,
      });
    }
  };

  const handleUpdateHydration = async (dateKey: string, glasses: number) => {
    const existing = dailyLogs.find((l) => l.dateKey === dateKey) || {
      uid: profile.uid,
      dateKey,
      steps: 0,
      caloriesBurned: 0,
      activeMinutes: 0,
      waterGlasses: 0,
      stepGoal: profile.dailyStepGoal,
      targetHit: false,
      completedWorkoutIds: [],
    };
    const updatedLog: DailyLog = {
      ...existing,
      waterGlasses: Math.min(30, Math.max(0, glasses)),
    };

    const nextDailyLogs = dailyLogs.some((l) => l.dateKey === dateKey)
      ? dailyLogs.map((l) => (l.dateKey === dateKey ? updatedLog : l))
      : [...dailyLogs, updatedLog].sort((a, b) => a.dateKey.localeCompare(b.dateKey));

    setDailyLogs(nextDailyLogs);
    if (user) {
      await upsertDailyLog(user.uid, updatedLog);
    }
  };

  const handleSaveGoalsModal = async (updates: {
    displayName: string;
    dailyStepGoal: number;
    dailyCalorieGoal: number;
    dailyActiveMinutesGoal: number;
    heightCm: number;
    startingWeightKg: number;
    currentWeightKg: number;
    targetWeightKg: number;
    unitSystem: UnitSystem;
  }) => {
    const nextProfile: UserProfile = {
      ...profile,
      ...updates,
    };

    const updatedDaily = dailyLogs.map((l) =>
      l.dateKey === selectedDateKey
        ? {
            ...l,
            stepGoal: updates.dailyStepGoal,
            targetHit: l.steps >= updates.dailyStepGoal,
          }
        : l
    );

    setProfile(nextProfile);
    setDailyLogs(updatedDaily);

    if (user) {
      await updateProfileTargetsAndBody(user.uid, updates);
      const targetLog = updatedDaily.find((l) => l.dateKey === selectedDateKey);
      if (targetLog) {
        await upsertDailyLog(user.uid, targetLog);
      }
    }

    await syncRewardsAndTotals({
      nextProfile,
      nextDailyLogs: updatedDaily,
      nextWeightLogs: weightLogs,
      nextWorkoutLogs: workoutLogs,
    });
  };

  const handleLogWeight = async (params: {
    dateKey: string;
    weightKg: number;
    note: string;
  }) => {
    const bmi = calculateBMI(params.weightKg, profile.heightCm);
    let created: WeightLog;

    if (user) {
      created = await addWeightLogEntry(user.uid, {
        dateKey: params.dateKey,
        weightKg: params.weightKg,
        heightCm: profile.heightCm,
        note: params.note,
      });
    } else {
      created = {
        id: `local-w-${Date.now()}`,
        uid: profile.uid,
        dateKey: params.dateKey,
        weightKg: params.weightKg,
        bmi,
        note: params.note,
      };
    }

    const nextWeightLogs = [...weightLogs, created].sort((a, b) =>
      a.dateKey.localeCompare(b.dateKey)
    );
    setWeightLogs(nextWeightLogs);

    const latestWeight = nextWeightLogs[nextWeightLogs.length - 1]?.weightKg ?? params.weightKg;
    const nextProfile: UserProfile = {
      ...profile,
      currentWeightKg: latestWeight,
    };

    await syncRewardsAndTotals({
      nextProfile,
      nextDailyLogs: dailyLogs,
      nextWeightLogs,
      nextWorkoutLogs: workoutLogs,
    });
  };

  const handleDeleteWeightLog = async (logId: string) => {
    if (weightLogs.length <= 1) return;
    if (user) {
      await deleteWeightLogEntry(user.uid, logId);
    }
    const nextWeightLogs = weightLogs.filter((w) => w.id !== logId);
    setWeightLogs(nextWeightLogs);

    const latestWeight =
      nextWeightLogs[nextWeightLogs.length - 1]?.weightKg ?? profile.currentWeightKg;
    const nextProfile: UserProfile = {
      ...profile,
      currentWeightKg: latestWeight,
    };
    setProfile(nextProfile);

    if (user) {
      await updateProfileProgressAndRewards(user.uid, {
        activeThemeId: nextProfile.activeThemeId,
        unlockedThemes: nextProfile.unlockedThemes,
        unlockedBadges: nextProfile.unlockedBadges,
        totalStepsAllTime: nextProfile.totalStepsAllTime,
        totalWorkoutsCompleted: nextProfile.totalWorkoutsCompleted,
        currentStreakDays: nextProfile.currentStreakDays,
        currentWeightKg: nextProfile.currentWeightKg,
      });
    }
  };

  const handleUpdateBodyMetrics = async (params: {
    heightCm: number;
    targetWeightKg: number;
  }) => {
    const nextProfile: UserProfile = {
      ...profile,
      heightCm: params.heightCm,
      targetWeightKg: params.targetWeightKg,
    };
    setProfile(nextProfile);
    if (user) {
      await updateProfileTargetsAndBody(user.uid, {
        displayName: nextProfile.displayName,
        dailyStepGoal: nextProfile.dailyStepGoal,
        dailyCalorieGoal: nextProfile.dailyCalorieGoal,
        dailyActiveMinutesGoal: nextProfile.dailyActiveMinutesGoal,
        heightCm: nextProfile.heightCm,
        startingWeightKg: nextProfile.startingWeightKg,
        currentWeightKg: nextProfile.currentWeightKg,
        targetWeightKg: nextProfile.targetWeightKg,
        unitSystem: nextProfile.unitSystem,
      });
    }
  };

  const handleCompleteRoutine = async (routine: ExerciseRoutine, caloriesBurned: number) => {
    let createdWorkout: WorkoutLog;
    if (user) {
      createdWorkout = await addWorkoutLogEntry(user.uid, {
        routineId: routine.id,
        routineTitle: routine.title,
        durationMinutes: routine.durationMinutes,
        caloriesBurned,
        stepsAdded: routine.estimatedSteps,
        dateKey: todayKey,
      });
    } else {
      createdWorkout = {
        id: `local-wk-${Date.now()}`,
        uid: profile.uid,
        routineId: routine.id,
        routineTitle: routine.title,
        durationMinutes: routine.durationMinutes,
        caloriesBurned,
        stepsAdded: routine.estimatedSteps,
        dateKey: todayKey,
      };
    }

    const nextWorkoutLogs = [createdWorkout, ...workoutLogs];
    setWorkoutLogs(nextWorkoutLogs);

    const existingToday = dailyLogs.find((l) => l.dateKey === todayKey) || todayLog;
    const nextSteps = existingToday.steps + routine.estimatedSteps;
    const wasTargetHit = existingToday.targetHit || existingToday.steps >= existingToday.stepGoal;
    const isNowTargetHit = nextSteps >= existingToday.stepGoal;

    const updatedToday: DailyLog = {
      ...existingToday,
      steps: nextSteps,
      caloriesBurned: existingToday.caloriesBurned + caloriesBurned,
      activeMinutes: existingToday.activeMinutes + routine.durationMinutes,
      targetHit: isNowTargetHit,
      completedWorkoutIds: Array.from(
        new Set([...(existingToday.completedWorkoutIds || []), routine.id])
      ).slice(0, 20),
    };

    const nextDailyLogs = dailyLogs.some((l) => l.dateKey === todayKey)
      ? dailyLogs.map((l) => (l.dateKey === todayKey ? updatedToday : l))
      : [...dailyLogs, updatedToday].sort((a, b) => a.dateKey.localeCompare(b.dateKey));

    setDailyLogs(nextDailyLogs);

    if (user) {
      await upsertDailyLog(user.uid, updatedToday);
    }

    const nextProfile: UserProfile = {
      ...profile,
      totalStepsAllTime: profile.totalStepsAllTime + routine.estimatedSteps,
      totalWorkoutsCompleted: profile.totalWorkoutsCompleted + 1,
    };

    await syncRewardsAndTotals({
      nextProfile,
      nextDailyLogs,
      nextWeightLogs: weightLogs,
      nextWorkoutLogs,
      justHitTarget: !wasTargetHit && isNowTargetHit,
    });
  };

  const handleSelectTheme = async (themeId: ThemeId) => {
    if (!profile.unlockedThemes.includes(themeId)) return;
    const nextProfile: UserProfile = {
      ...profile,
      activeThemeId: themeId,
    };
    setProfile(nextProfile);
    if (user) {
      await updateProfileProgressAndRewards(user.uid, {
        activeThemeId: nextProfile.activeThemeId,
        unlockedThemes: nextProfile.unlockedThemes,
        unlockedBadges: nextProfile.unlockedBadges,
        totalStepsAllTime: nextProfile.totalStepsAllTime,
        totalWorkoutsCompleted: nextProfile.totalWorkoutsCompleted,
        currentStreakDays: nextProfile.currentStreakDays,
        currentWeightKg: nextProfile.currentWeightKg,
      });
    }
  };

  const navItems: Array<{ id: NavTab; label: string; icon: typeof Footprints }> = [
    { id: 'overview', label: 'Dashboard', icon: Footprints },
    { id: 'weight', label: 'Weight & BMI', icon: Scale },
    { id: 'routines', label: 'Routines', icon: Dumbbell },
    { id: 'rewards', label: 'Rewards', icon: Award },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-24 md:pb-12 transition-colors">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-[56px] bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-hairline)]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="text-lg font-display font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
          >
            StrideCraft
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-[var(--accent-primary)] text-[var(--text-primary)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In to Save
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Viewport Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
        {/* Quiet Guest Sync Notice or Auth Feedback */}
        {authReady && !user && (
          <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <p className="text-[var(--text-secondary)]">
              Exploring in preview mode. Sign in with Google to persist your steps, weight history, badges, and unlocked themes across devices.
            </p>
            <button
              type="button"
              onClick={handleSignIn}
              className="font-medium text-[var(--accent-ink)] hover:underline whitespace-nowrap shrink-0"
            >
              Connect Google Account
            </button>
          </div>
        )}

        {authError && (
          <div className="bg-[var(--danger-soft)] text-[var(--danger-ink)] rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs font-medium">
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              aria-label="Dismiss error"
              className="p-1 rounded hover:bg-black/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Reward / Milestone Notification Banner */}
        {rewardToast && (
          <div className="bg-[var(--bg-surface)] border border-[var(--accent-primary)] rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)] flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {rewardToast.title}
                </div>
                <div className="text-xs text-[var(--text-secondary)]">{rewardToast.subtitle}</div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('rewards');
                  setRewardToast(null);
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
              >
                View Rewards
              </button>
              <button
                type="button"
                onClick={() => setRewardToast(null)}
                aria-label="Dismiss reward notification"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {syncingAuth ? (
          <div className="py-16 text-center text-sm text-[var(--text-muted)]">
            Loading your fitness profile and progress...
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <StepCounterDashboard
                profile={profile}
                dailyLogs={dailyLogs}
                selectedDateKey={selectedDateKey}
                onSelectDateKey={setSelectedDateKey}
                onAddSteps={handleAddSteps}
                onUpdateHydration={handleUpdateHydration}
                onResetDaySteps={handleResetDaySteps}
                onOpenGoalsModal={() => setGoalsModalOpen(true)}
                onStartRoutine={(routine) => {
                  setActiveTab('routines');
                  setActiveRoutine(routine);
                }}
                onNavigateTab={(tab) => setActiveTab(tab)}
              />
            )}

            {activeTab === 'weight' && (
              <WeightProgressDashboard
                profile={profile}
                todayLog={todayLog}
                weightLogs={weightLogs}
                onLogWeight={handleLogWeight}
                onDeleteWeightLog={handleDeleteWeightLog}
                onUpdateBodyMetrics={handleUpdateBodyMetrics}
                onStartRoutine={(routine) => {
                  setActiveTab('routines');
                  setActiveRoutine(routine);
                }}
              />
            )}

            {activeTab === 'routines' && (
              <RoutinesView
                profile={profile}
                todayLog={todayLog}
                workoutLogs={workoutLogs}
                activeRoutine={activeRoutine}
                onStartRoutine={setActiveRoutine}
                onCloseRoutinePlayer={() => setActiveRoutine(null)}
                onCompleteRoutine={handleCompleteRoutine}
              />
            )}

            {activeTab === 'rewards' && (
              <RewardsGallery
                profile={profile}
                dailyLogs={dailyLogs}
                weightLogs={weightLogs}
                workoutLogs={workoutLogs}
                onSelectTheme={handleSelectTheme}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-hairline)] grid grid-cols-4 items-center"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[76px]">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Goals & Body Profile Modal */}
      {goalsModalOpen && (
        <GoalsModal
          isOpen={goalsModalOpen}
          profile={profile}
          onClose={() => setGoalsModalOpen(false)}
          onSave={handleSaveGoalsModal}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StrideCraftApp />
    </ErrorBoundary>
  );
}
