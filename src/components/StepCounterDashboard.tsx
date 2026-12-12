import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Activity,
  Check,
  Droplets,
  Flame,
  Footprints,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Timer,
} from 'lucide-react';
import {
  HERO_BANNER_IMAGE,
  stepsToDistance,
  tailorRoutinesForProgress,
} from '../data/fitnessCatalog';
import type { DailyLog, ExerciseRoutine, UserProfile } from '../types/fitness';

interface StepCounterDashboardProps {
  profile: UserProfile;
  dailyLogs: DailyLog[];
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
  onAddSteps: (dateKey: string, deltaSteps: number, extraMinutes?: number) => Promise<void>;
  onUpdateHydration: (dateKey: string, glasses: number) => Promise<void>;
  onResetDaySteps: (dateKey: string) => Promise<void>;
  onOpenGoalsModal: () => void;
  onStartRoutine: (routine: ExerciseRoutine) => void;
  onNavigateTab: (tab: 'weight' | 'routines' | 'rewards') => void;
}

type StridePace = 'walk' | 'brisk' | 'jog';

const PACE_CONFIG: Record<StridePace, { label: string; spm: number }> = {
  walk: { label: 'Easy Walk · 105 spm', spm: 105 },
  brisk: { label: 'Brisk · 128 spm', spm: 128 },
  jog: { label: 'Light Jog · 154 spm', spm: 154 },
};

export function StepCounterDashboard({
  profile,
  dailyLogs,
  selectedDateKey,
  onSelectDateKey,
  onAddSteps,
  onUpdateHydration,
  onResetDaySteps,
  onOpenGoalsModal,
  onStartRoutine,
  onNavigateTab,
}: StepCounterDashboardProps) {
  const [customStepsInput, setCustomStepsInput] = useState('');
  const [liveSessionActive, setLiveSessionActive] = useState(false);
  const [livePace, setLivePace] = useState<StridePace>('brisk');
  const [liveSeconds, setLiveSeconds] = useState(0);
  const [liveSteps, setLiveSteps] = useState(0);
  const [motionSensorActive, setMotionSensorActive] = useState(false);
  const [heroImgError, setHeroImgError] = useState(false);

  const lastAccelPeakRef = useRef<number>(0);

  const activeLog =
    dailyLogs.find((l) => l.dateKey === selectedDateKey) ||
    ({
      uid: profile.uid,
      dateKey: selectedDateKey,
      steps: 0,
      caloriesBurned: 0,
      activeMinutes: 0,
      waterGlasses: 0,
      stepGoal: profile.dailyStepGoal,
      targetHit: false,
      completedWorkoutIds: [],
    } satisfies DailyLog);

  const stepGoal = activeLog.stepGoal || profile.dailyStepGoal;
  const displayedSteps = activeLog.steps + (liveSessionActive ? liveSteps : 0);
  const stepProgress = Math.min(100, Math.round((displayedSteps / Math.max(1, stepGoal)) * 100));
  const remainingSteps = Math.max(0, stepGoal - displayedSteps);
  const targetAchieved = displayedSteps >= stepGoal;

  const calorieProgress = Math.min(
    100,
    Math.round((activeLog.caloriesBurned / Math.max(1, profile.dailyCalorieGoal)) * 100)
  );
  const minutesProgress = Math.min(
    100,
    Math.round((activeLog.activeMinutes / Math.max(1, profile.dailyActiveMinutesGoal)) * 100)
  );

  const tailoredTop = tailorRoutinesForProgress(profile, activeLog)[0];

  // Live walk cadence timer + optional DeviceMotion pedometer
  useEffect(() => {
    if (!liveSessionActive) return;

    const timer = window.setInterval(() => {
      setLiveSeconds((prev) => prev + 1);
      // Add fractional steps per second based on selected pace when not overridden by motion
      const spm = PACE_CONFIG[livePace].spm;
      setLiveSteps((prev) => prev + Math.round(spm / 60));
    }, 1000);

    const handleDeviceMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc) return;
      const magnitude = Math.sqrt(
        (acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2
      );
      const now = Date.now();
      if (magnitude > 12.6 && now - lastAccelPeakRef.current > 320) {
        lastAccelPeakRef.current = now;
        setMotionSensorActive(true);
        setLiveSteps((prev) => prev + 1);
      }
    };

    if (typeof window !== 'undefined' && 'DeviceMotionEvent' in window) {
      window.addEventListener('devicemotion', handleDeviceMotion);
    }

    return () => {
      window.clearInterval(timer);
      if (typeof window !== 'undefined' && 'DeviceMotionEvent' in window) {
        window.removeEventListener('devicemotion', handleDeviceMotion);
      }
    };
  }, [liveSessionActive, livePace]);

  const handleToggleLiveSession = async () => {
    if (!liveSessionActive) {
      setLiveSeconds(0);
      setLiveSteps(0);
      setMotionSensorActive(false);
      setLiveSessionActive(true);
    } else {
      setLiveSessionActive(false);
      if (liveSteps > 0) {
        const extraMins = Math.max(1, Math.round(liveSeconds / 60));
        await onAddSteps(selectedDateKey, liveSteps, extraMins);
      }
      setLiveSeconds(0);
      setLiveSteps(0);
    }
  };

  const handleCustomSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(customStepsInput, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    setCustomStepsInput('');
    await onAddSteps(selectedDateKey, parsed);
  };

  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const formatDatePill = (dateKey: string) => {
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    return {
      weekday: dt.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2),
      dayNum: String(d).padStart(2, '0'),
    };
  };

  // Ring geometry
  const ringRadius = 86;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = ringCircumference - (stepProgress / 100) * ringCircumference;

  return (
    <div className="space-y-8">
      {/* 7-Day Interactive Date Strip */}
      <section aria-label="Weekly step calendar" className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {dailyLogs.slice(-7).map((day) => {
            const { weekday, dayNum } = formatDatePill(day.dateKey);
            const isSelected = day.dateKey === selectedDateKey;
            const hit = day.targetHit || day.steps >= (day.stepGoal || profile.dailyStepGoal);
            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => onSelectDateKey(day.dateKey)}
                className={`min-w-[64px] min-h-[64px] px-3 py-2 rounded-xl border text-center transition-colors shrink-0 flex flex-col items-center justify-center gap-0.5 ${
                  isSelected
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)] border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <span
                  className={`text-[11px] font-medium ${
                    isSelected ? 'opacity-90' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {weekday}
                </span>
                <span className="text-base font-semibold font-mono-num">{dayNum}</span>
                <span
                  className={`text-[10px] font-mono-num flex items-center gap-0.5 ${
                    isSelected
                      ? 'opacity-95'
                      : hit
                      ? 'text-[var(--success-ink)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {hit && <Check className="w-3 h-3" aria-hidden="true" />}
                  {day.steps >= 1000 ? `${(day.steps / 1000).toFixed(1)}k` : day.steps}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenGoalsModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="w-4 h-4" />
          Edit Daily Targets
        </button>
      </section>

      {/* Hero Split: Dominant Step Counter Ring + Editorial Context Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Primary Step Ring & Controls */}
        <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
                Daily Step Counter
              </h1>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                {selectedDateKey} · Goal {stepGoal.toLocaleString()} steps ·{' '}
                {targetAchieved
                  ? 'Daily target achieved'
                  : `${remainingSteps.toLocaleString()} steps remaining`}
              </p>
            </div>

            {activeLog.steps > 0 && !liveSessionActive && (
              <button
                type="button"
                onClick={() => onResetDaySteps(selectedDateKey)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Day
              </button>
            )}
          </div>

          {/* Ring + Live Stride Pacer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
            <div className="flex items-center justify-center">
              <div className="relative w-[208px] h-[208px] flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
                  <circle
                    cx="100"
                    cy="100"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--bg-subtle)"
                    strokeWidth="14"
                  />
                  <circle
                    cx="100"
                    cy="100"
                    r={ringRadius}
                    fill="none"
                    stroke={targetAchieved ? 'var(--success-ink)' : 'var(--accent-primary)'}
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-300"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                  <Footprints
                    className="w-5 h-5 mb-1 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                  <span className="text-3xl sm:text-4xl font-bold font-mono-num tracking-tight text-[var(--text-primary)]">
                    {displayedSteps.toLocaleString()}
                  </span>
                  <span className="text-xs font-mono-num text-[var(--text-muted)] mt-1">
                    {stepProgress}% of {stepGoal.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Live Pedometer Session & Quick Add */}
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[var(--bg-subtle)] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                    {liveSessionActive && (
                      <span className="w-2 h-2 rounded-full bg-[var(--success-ink)] animate-pulse" />
                    )}
                    Live Stride Pacer
                  </span>
                  <span className="text-xs font-mono-num text-[var(--text-muted)]">
                    {liveSessionActive
                      ? `${formatDuration(liveSeconds)} · +${liveSteps.toLocaleString()}`
                      : motionSensorActive
                      ? 'Sensor Ready'
                      : 'Cadence Mode'}
                  </span>
                </div>

                {!liveSessionActive ? (
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(PACE_CONFIG) as StridePace[]).map((paceKey) => (
                      <button
                        key={paceKey}
                        type="button"
                        onClick={() => setLivePace(paceKey)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                          livePace === paceKey
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {PACE_CONFIG[paceKey].label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Counting steps at {PACE_CONFIG[livePace].spm} spm
                    {motionSensorActive ? ' + motion sensor' : ''}. Stop to log steps.
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleToggleLiveSession}
                  className={`w-full py-2.5 px-4 text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 transition-colors ${
                    liveSessionActive
                      ? 'bg-[var(--success-ink)] text-white hover:opacity-90'
                      : 'bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]'
                  }`}
                >
                  {liveSessionActive ? (
                    <>
                      <Pause className="w-4 h-4" />
                      Stop & Save {liveSteps.toLocaleString()} Steps
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      Start Live Walk
                    </>
                  )}
                </button>
              </div>

              {/* Quick Step Increments */}
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  {[500, 1000, 2500].map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => onAddSteps(selectedDateKey, amount)}
                      className="min-h-[42px] px-2 py-2 text-xs font-medium font-mono-num rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap"
                    >
                      +{amount.toLocaleString()}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleCustomSubmit} className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    max={50000}
                    placeholder="Custom steps..."
                    value={customStepsInput}
                    onChange={(e) => setCustomStepsInput(e.target.value)}
                    aria-label="Custom steps to add"
                    className="flex-1 min-w-0 px-3 py-2 text-sm font-mono-num rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 text-xs font-medium rounded-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--border-hairline)] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>

        {/* Right Hero Column: Editorial Visual & Daily Snapshot */}
        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-[var(--border-hairline)] min-h-[280px] flex flex-col justify-end bg-[var(--bg-subtle)]">
          {!heroImgError ? (
            <img
              src={HERO_BANNER_IMAGE}
              alt="Runner striding along a sunlit waterfront trail"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgError(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg-subtle)]">
              <Activity className="w-16 h-16 text-[var(--text-muted)] opacity-40" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
          <div className="relative p-6 sm:p-8 text-white space-y-4">
            <div className="flex items-center gap-2 text-xs text-white/80">
              <span>Current Streak {profile.currentStreakDays} days</span>
              <span aria-hidden="true">·</span>
              <span>Distance {stepsToDistance(displayedSteps, profile.unitSystem)}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold leading-snug text-balance">
              {targetAchieved
                ? 'Daily step target locked in. Keep your streak rolling.'
                : 'Every brisk kilometer accelerates your calorie deficit.'}
            </h2>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigateTab('weight')}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-white text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                Open Weight & BMI Dashboard
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('rewards')}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-white/15 text-white backdrop-blur-sm hover:bg-white/25 transition-colors whitespace-nowrap"
              >
                {profile.unlockedBadges.length} Badges Earned
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Daily Fitness Goal Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Distance Covered</span>
            <Footprints className="w-4 h-4 text-[var(--accent-primary)]" />
          </div>
          <div className="text-2xl font-bold font-mono-num text-[var(--text-primary)]">
            {stepsToDistance(displayedSteps, profile.unitSystem)}
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Lifetime {profile.totalStepsAllTime.toLocaleString()} steps
          </p>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Active Calories</span>
            <Flame className="w-4 h-4 text-[var(--warning-ink)]" />
          </div>
          <div className="text-2xl font-bold font-mono-num text-[var(--text-primary)]">
            {activeLog.caloriesBurned.toLocaleString()}{' '}
            <span className="text-sm font-normal text-[var(--text-muted)]">
              / {profile.dailyCalorieGoal} kcal
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
              style={{ width: `${calorieProgress}%` }}
            />
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Active Minutes</span>
            <Timer className="w-4 h-4 text-[var(--accent-primary)]" />
          </div>
          <div className="text-2xl font-bold font-mono-num text-[var(--text-primary)]">
            {activeLog.activeMinutes}{' '}
            <span className="text-sm font-normal text-[var(--text-muted)]">
              / {profile.dailyActiveMinutesGoal} min
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--success-ink)] transition-all"
              style={{ width: `${minutesProgress}%` }}
            />
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Hydration Goal</span>
            <Droplets className="w-4 h-4 text-[var(--accent-primary)]" />
          </div>
          <div className="text-2xl font-bold font-mono-num text-[var(--text-primary)]">
            {activeLog.waterGlasses}{' '}
            <span className="text-sm font-normal text-[var(--text-muted)]">/ 8 glasses</span>
          </div>
          <div className="grid grid-cols-8 gap-1 pt-0.5">
            {Array.from({ length: 8 }).map((_, idx) => {
              const filled = idx < activeLog.waterGlasses;
              return (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Set hydration to ${idx + 1} glasses`}
                  onClick={() =>
                    onUpdateHydration(
                      selectedDateKey,
                      filled && idx + 1 === activeLog.waterGlasses ? idx : idx + 1
                    )
                  }
                  className={`h-5 rounded transition-colors ${
                    filled
                      ? 'bg-[var(--accent-primary)]'
                      : 'bg-[var(--bg-subtle)] hover:bg-[var(--border-hairline)]'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* Recommended Weight-Loss Routine Spotlight */}
      {tailoredTop && (
        <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs text-[var(--text-muted)] flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[var(--accent-ink)]">Tailored For Today</span>
              <span aria-hidden="true">·</span>
              <span>{tailoredTop.routine.durationMinutes} min</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{tailoredTop.personalizedCalories} kcal</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                +{tailoredTop.routine.estimatedSteps.toLocaleString()} steps
              </span>
            </div>
            <h3 className="text-xl font-semibold text-[var(--text-primary)]">
              {tailoredTop.routine.title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {tailoredTop.matchReason}. {tailoredTop.routine.summary}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('routines')}
              className="px-4 py-2.5 text-sm font-medium rounded-lg border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap"
            >
              All Routines
            </button>
            <button
              type="button"
              onClick={() => onStartRoutine(tailoredTop.routine)}
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
            >
              Start Routine
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
