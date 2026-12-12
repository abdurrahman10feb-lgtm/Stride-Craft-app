import { Check, Lock } from 'lucide-react';
import { BADGES, THEMES } from '../data/fitnessCatalog';
import type { DailyLog, ThemeId, UserProfile, WeightLog, WorkoutLog } from '../types/fitness';
import { BadgeMedallion } from './BadgeMedallion';

interface RewardsGalleryProps {
  profile: UserProfile;
  dailyLogs: DailyLog[];
  weightLogs: WeightLog[];
  workoutLogs: WorkoutLog[];
  onSelectTheme: (themeId: ThemeId) => Promise<void>;
}

export function RewardsGallery({
  profile,
  dailyLogs,
  weightLogs,
  workoutLogs,
  onSelectTheme,
}: RewardsGalleryProps) {
  const maxDailySteps = dailyLogs.reduce((m, l) => Math.max(m, l.steps), 0);
  const maxDailyCalories = dailyLogs.reduce((m, l) => Math.max(m, l.caloriesBurned), 0);
  const targetDaysCount = dailyLogs.filter((l) => l.targetHit || l.steps >= l.stepGoal).length;
  const weightLostKg = Math.max(0, profile.startingWeightKg - profile.currentWeightKg);
  const totalWorkouts = Math.max(profile.totalWorkoutsCompleted, workoutLogs.length);

  const getBadgeProgressPct = (badgeId: string): number => {
    switch (badgeId) {
      case 'first-stride':
        return Math.min(100, Math.round((maxDailySteps / 2500) * 100));
      case 'target-crusher':
        return targetDaysCount >= 1 ? 100 : Math.min(99, Math.round((maxDailySteps / profile.dailyStepGoal) * 100));
      case 'ten-k-club':
        return Math.min(100, Math.round((maxDailySteps / 10000) * 100));
      case 'calorie-torch':
        return Math.min(100, Math.round((maxDailyCalories / 500) * 100));
      case 'three-day-momentum':
        return Math.min(100, Math.round((Math.max(targetDaysCount, profile.currentStreakDays) / 3) * 100));
      case 'scale-pioneer':
        return Math.min(100, Math.round((weightLogs.length / 2) * 100));
      case 'first-kilo-shed':
        return Math.min(100, Math.round((weightLostKg / 1.0) * 100));
      case 'routine-finisher':
        return Math.min(100, Math.round((totalWorkouts / 3) * 100));
      default:
        return 0;
    }
  };

  return (
    <div className="space-y-10">
      {/* Header Summary */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            Badges & Unlockable Themes
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Hit daily step goals, shed weight milestones, and complete routines to earn virtual medallions and visual palettes.
          </p>
        </div>

        <div className="text-sm font-mono-num text-[var(--text-secondary)] shrink-0">
          {profile.unlockedBadges.length}/{BADGES.length} Badges · {profile.unlockedThemes.length}/{THEMES.length} Themes
        </div>
      </div>

      {/* Unlockable Visual Themes Studio */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">Unlockable Themes</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Switch your dashboard canvas at any time using themes unlocked through fitness consistency.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {THEMES.map((theme) => {
            const isUnlocked = profile.unlockedThemes.includes(theme.id);
            const isActive = profile.activeThemeId === theme.id;

            return (
              <div
                key={theme.id}
                className={`bg-[var(--bg-surface)] border rounded-2xl p-5 flex flex-col justify-between gap-5 transition-colors ${
                  isActive
                    ? 'border-[var(--accent-primary)]'
                    : 'border-[var(--border-hairline)]'
                }`}
              >
                <div className="space-y-4">
                  {/* Live Color Palette Preview Strip */}
                  <div
                    className="h-20 rounded-xl border border-black/10 p-3 flex items-end justify-between"
                    style={{ backgroundColor: theme.swatches.canvas }}
                  >
                    <div
                      className="px-2.5 py-1 rounded-md text-xs font-semibold shadow-sm"
                      style={{
                        backgroundColor: theme.swatches.surface,
                        color: theme.swatches.ink,
                      }}
                    >
                      {theme.name}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-5 h-5 rounded-full border border-black/15"
                        style={{ backgroundColor: theme.swatches.surface }}
                      />
                      <span
                        className="w-5 h-5 rounded-full border border-black/15"
                        style={{ backgroundColor: theme.swatches.accent }}
                      />
                      <span
                        className="w-5 h-5 rounded-full border border-black/15"
                        style={{ backgroundColor: theme.swatches.ink }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-semibold text-[var(--text-primary)]">
                        {theme.name}
                      </h3>
                      <span className="text-xs text-[var(--text-muted)]">
                        {theme.isDark ? 'Dark' : 'Light'}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {theme.description}
                    </p>
                  </div>
                </div>

                {isUnlocked ? (
                  <button
                    type="button"
                    disabled={isActive}
                    onClick={() => onSelectTheme(theme.id)}
                    className={`w-full py-2.5 px-4 text-xs font-medium rounded-lg inline-flex items-center justify-center gap-2 transition-colors ${
                      isActive
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)] cursor-default'
                        : 'bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]'
                    }`}
                  >
                    {isActive ? (
                      <>
                        <Check className="w-4 h-4" />
                        Active Theme
                      </>
                    ) : (
                      'Apply Theme'
                    )}
                  </button>
                ) : (
                  <div className="py-2.5 px-3 rounded-lg bg-[var(--bg-subtle)] text-xs text-[var(--text-muted)] flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>{theme.unlockRequirementLabel}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Virtual Badges Vault */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">Virtual Badges</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Every medallion unlocks automatically as your step streaks, calorie burns, and weight-loss logs grow.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {BADGES.map((badge) => {
            const unlocked = profile.unlockedBadges.includes(badge.id);
            const pct = unlocked ? 100 : getBadgeProgressPct(badge.id);

            return (
              <div
                key={badge.id}
                className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className="shrink-0">
                    <BadgeMedallion badge={badge} unlocked={unlocked} size={56} />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs text-[var(--text-muted)]">
                      {unlocked ? 'Unlocked' : 'Locked'} · {badge.tier}
                    </div>
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      {badge.title}
                    </h3>
                  </div>
                </div>

                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {badge.description}
                </p>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono-num text-[var(--text-muted)]">
                    <span>{badge.criteriaLabel}</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        unlocked ? 'bg-[var(--success-ink)]' : 'bg-[var(--accent-primary)]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
