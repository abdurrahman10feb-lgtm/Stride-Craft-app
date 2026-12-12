import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  SkipForward,
  X,
} from 'lucide-react';
import {
  calculateRoutineCalories,
  formatWeightValue,
  tailorRoutinesForProgress,
} from '../data/fitnessCatalog';
import type {
  DailyLog,
  ExerciseRoutine,
  RoutineCategory,
  UserProfile,
  WorkoutLog,
} from '../types/fitness';

interface RoutinesViewProps {
  profile: UserProfile;
  todayLog: DailyLog;
  workoutLogs: WorkoutLog[];
  activeRoutine: ExerciseRoutine | null;
  onStartRoutine: (routine: ExerciseRoutine) => void;
  onCloseRoutinePlayer: () => void;
  onCompleteRoutine: (routine: ExerciseRoutine, caloriesBurned: number) => Promise<void>;
}

type FilterKey = 'all' | 'best' | RoutineCategory;

export function RoutinesView({
  profile,
  todayLog,
  workoutLogs,
  activeRoutine,
  onStartRoutine,
  onCloseRoutinePlayer,
  onCompleteRoutine,
}: RoutinesViewProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  // Guided Workout Player State
  const [stepIdx, setStepIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [completing, setCompleting] = useState(false);

  const tailored = useMemo(
    () => tailorRoutinesForProgress(profile, todayLog),
    [profile, todayLog]
  );

  const filteredRoutines = useMemo(() => {
    if (filter === 'all') return tailored;
    if (filter === 'best') return tailored.slice(0, 3);
    return tailored.filter((item) => item.routine.category === filter);
  }, [tailored, filter]);

  // Reset player whenever activeRoutine opens
  useEffect(() => {
    if (!activeRoutine) return;
    setStepIdx(0);
    setSecondsLeft(activeRoutine.exercises[0]?.seconds || 60);
    setIsPaused(false);
  }, [activeRoutine]);

  // Interval countdown ticker
  useEffect(() => {
    if (!activeRoutine || isPaused) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        // Advance to next exercise automatically
        if (stepIdx < activeRoutine.exercises.length - 1) {
          const nextIdx = stepIdx + 1;
          setStepIdx(nextIdx);
          return activeRoutine.exercises[nextIdx].seconds;
        }
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeRoutine, isPaused, stepIdx]);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleCompleteNow = async () => {
    if (!activeRoutine || completing) return;
    setCompleting(true);
    try {
      const cals = calculateRoutineCalories(
        activeRoutine.met,
        profile.currentWeightKg,
        activeRoutine.durationMinutes
      );
      await onCompleteRoutine(activeRoutine, cals);
      onCloseRoutinePlayer();
    } finally {
      setCompleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            Weight-Loss Exercise Routines
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Calorie burns are calibrated for {formatWeightValue(profile.currentWeightKg, profile.unitSystem)} and ranked by your daily deficit.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] overflow-x-auto">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'best', label: 'Best Match' },
              { id: 'low-impact', label: 'Low Impact' },
              { id: 'hiit', label: 'HIIT' },
              { id: 'strength', label: 'Strength' },
              { id: 'cardio', label: 'Cardio' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Routines Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRoutines.map(({ routine, personalizedCalories, matchReason, isTopPick }) => {
          const isExpanded = expandedId === routine.id;
          const completedToday = (todayLog.completedWorkoutIds || []).includes(routine.id);
          const hasImg = Boolean(routine.imageUrl) && !imgErrors[routine.id];

          return (
            <article
              key={routine.id}
              className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] w-full bg-[var(--bg-subtle)] overflow-hidden relative">
                  {hasImg ? (
                    <img
                      src={routine.imageUrl}
                      alt={routine.title}
                      referrerPolicy="no-referrer"
                      onError={() => setImgErrors((prev) => ({ ...prev, [routine.id]: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-center bg-[var(--bg-subtle)]">
                      <Activity className="w-10 h-10 text-[var(--accent-primary)] opacity-75" />
                      <span className="text-xs font-medium text-[var(--text-muted)]">
                        {routine.intensity} · {routine.impactLevel}
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-5 space-y-3">
                  <div className="text-xs text-[var(--text-muted)] flex flex-wrap items-center gap-1.5">
                    {isTopPick && (
                      <>
                        <span className="font-semibold text-[var(--accent-ink)]">Top Pick</span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span>{routine.durationMinutes} min</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{personalizedCalories} kcal</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">+{routine.estimatedSteps.toLocaleString()} steps</span>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                      {routine.title}
                    </h2>
                    {completedToday && (
                      <CheckCircle2
                        className="w-5 h-5 text-[var(--success-ink)] shrink-0 mt-0.5"
                        aria-label="Completed today"
                      />
                    )}
                  </div>

                  <p className="text-xs font-medium text-[var(--accent-ink)]">{matchReason}</p>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {routine.summary}
                  </p>

                  {/* Expandable Exercise Sequence */}
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : routine.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    {isExpanded ? (
                      <>
                        Hide {routine.exercises.length} phases <ChevronUp className="w-3.5 h-3.5" />
                      </>
                    ) : (
                      <>
                        View {routine.exercises.length} phases <ChevronDown className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>

                  {isExpanded && (
                    <ol className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
                      {routine.exercises.map((step, idx) => (
                        <li key={step.name} className="text-xs space-y-0.5">
                          <div className="flex items-center justify-between gap-2 font-medium text-[var(--text-primary)]">
                            <span>
                              {idx + 1}. {step.name}
                            </span>
                            <span className="font-mono-num text-[var(--text-muted)] shrink-0">
                              {Math.round(step.seconds / 60)}m
                            </span>
                          </div>
                          <p className="text-[var(--text-secondary)]">{step.cue}</p>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </div>

              <div className="px-5 pb-5 pt-2">
                <button
                  type="button"
                  onClick={() => onStartRoutine(routine)}
                  className="w-full py-2.5 px-4 text-sm font-medium rounded-lg bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors inline-flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  Start Guided Routine
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Recent Completed Workouts */}
      {workoutLogs.length > 0 && (
        <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            Completed Routine History
          </h2>
          <div className="divide-y divide-[var(--border-hairline)]">
            {workoutLogs.slice(0, 6).map((wk) => (
              <div
                key={wk.id}
                className="py-3 flex flex-wrap items-center justify-between gap-4 text-sm"
              >
                <div>
                  <div className="font-medium text-[var(--text-primary)]">{wk.routineTitle}</div>
                  <div className="text-xs text-[var(--text-muted)] font-mono-num">
                    {wk.dateKey} · {wk.durationMinutes} min
                  </div>
                </div>
                <div className="text-xs font-mono-num text-[var(--text-secondary)] flex items-center gap-3">
                  <span>{wk.caloriesBurned} kcal burned</span>
                  <span aria-hidden="true">·</span>
                  <span>+{wk.stepsAdded.toLocaleString()} steps</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Guided Workout Player Modal */}
      {activeRoutine && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="player-routine-title"
        >
          <div className="w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs text-[var(--text-muted)]">
                  Phase {stepIdx + 1} of {activeRoutine.exercises.length} ·{' '}
                  {activeRoutine.durationMinutes} min routine
                </div>
                <h2
                  id="player-routine-title"
                  className="text-xl font-semibold text-[var(--text-primary)] mt-0.5"
                >
                  {activeRoutine.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseRoutinePlayer}
                aria-label="Close workout player"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Active Phase Timer */}
            <div className="p-6 rounded-xl bg-[var(--bg-subtle)] text-center space-y-3">
              <div className="text-5xl font-bold font-mono-num tracking-tight text-[var(--text-primary)]">
                {formatTimer(secondsLeft)}
              </div>
              <div className="text-base font-semibold text-[var(--text-primary)]">
                {activeRoutine.exercises[stepIdx]?.name}
              </div>
              <p className="text-xs text-[var(--text-secondary)] max-w-sm mx-auto leading-relaxed">
                {activeRoutine.exercises[stepIdx]?.cue}
              </p>
            </div>

            {/* Phase Progress Pills */}
            <div className="grid grid-cols-5 gap-1.5">
              {activeRoutine.exercises.map((ex, i) => (
                <button
                  key={ex.name}
                  type="button"
                  onClick={() => {
                    setStepIdx(i);
                    setSecondsLeft(ex.seconds);
                  }}
                  title={ex.name}
                  className={`h-2 rounded-full transition-colors ${
                    i < stepIdx
                      ? 'bg-[var(--success-ink)]'
                      : i === stepIdx
                      ? 'bg-[var(--accent-primary)]'
                      : 'bg-[var(--bg-subtle)]'
                  }`}
                />
              ))}
            </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  className="px-4 py-2.5 text-sm font-medium rounded-lg border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors inline-flex items-center gap-2"
                >
                  {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  {isPaused ? 'Resume' : 'Pause'}
                </button>

                {stepIdx < activeRoutine.exercises.length - 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = stepIdx + 1;
                      setStepIdx(next);
                      setSecondsLeft(activeRoutine.exercises[next].seconds);
                    }}
                    className="px-3.5 py-2.5 text-sm font-medium rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors inline-flex items-center gap-1.5"
                  >
                    <SkipForward className="w-4 h-4" />
                    Next
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={completing}
                onClick={handleCompleteNow}
                className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors inline-flex items-center gap-2 disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                {completing ? 'Logging...' : 'Complete & Log Burn'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
