import { useMemo, useState, type FormEvent } from 'react';
import { ArrowDownRight, ArrowUpRight, Play, Plus, Scale, Trash2 } from 'lucide-react';
import {
  calculateBMI,
  formatShortWeight,
  formatWeightValue,
  getBMICategory,
  getDateKey,
  getHealthyWeightRangeKg,
  kgToLbs,
  lbsToKg,
  tailorRoutinesForProgress,
} from '../data/fitnessCatalog';
import type { DailyLog, ExerciseRoutine, UserProfile, WeightLog } from '../types/fitness';

interface WeightProgressDashboardProps {
  profile: UserProfile;
  todayLog: DailyLog;
  weightLogs: WeightLog[];
  onLogWeight: (params: { dateKey: string; weightKg: number; note: string }) => Promise<void>;
  onDeleteWeightLog: (logId: string) => Promise<void>;
  onUpdateBodyMetrics: (params: {
    heightCm: number;
    targetWeightKg: number;
  }) => Promise<void>;
  onStartRoutine: (routine: ExerciseRoutine) => void;
}

type ChartRange = '14d' | '30d' | 'all';

export function WeightProgressDashboard({
  profile,
  todayLog,
  weightLogs,
  onLogWeight,
  onDeleteWeightLog,
  onUpdateBodyMetrics,
  onStartRoutine,
}: WeightProgressDashboardProps) {
  const unitLabel = profile.unitSystem === 'imperial' ? 'lbs' : 'kg';

  const [chartRange, setChartRange] = useState<ChartRange>('30d');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const [newWeightInput, setNewWeightInput] = useState(
    String(formatShortWeight(profile.currentWeightKg, profile.unitSystem))
  );
  const [newDateKey, setNewDateKey] = useState(getDateKey());
  const [newNote, setNewNote] = useState('');
  const [loggingWeight, setLoggingWeight] = useState(false);

  // Interactive BMI calculator state synced with profile
  const [calcHeightCm, setCalcHeightCm] = useState(String(profile.heightCm));
  const [calcTargetDisplay, setCalcTargetDisplay] = useState(
    String(formatShortWeight(profile.targetWeightKg, profile.unitSystem))
  );
  const [savingBody, setSavingBody] = useState(false);

  const sortedLogs = useMemo(
    () => [...weightLogs].sort((a, b) => a.dateKey.localeCompare(b.dateKey)),
    [weightLogs]
  );

  const filteredLogs = useMemo(() => {
    if (chartRange === 'all' || sortedLogs.length <= 2) return sortedLogs;
    const days = chartRange === '14d' ? 14 : 30;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    const cutoffKey = getDateKey(cutoff);
    const subset = sortedLogs.filter((l) => l.dateKey >= cutoffKey);
    return subset.length > 0 ? subset : sortedLogs;
  }, [sortedLogs, chartRange]);

  const currentWeightKg = profile.currentWeightKg;
  const startingWeightKg = profile.startingWeightKg;
  const targetWeightKg = profile.targetWeightKg;
  const deltaFromStartKg = Number((currentWeightKg - startingWeightKg).toFixed(1));
  const remainingToGoalKg = Number(Math.max(0, currentWeightKg - targetWeightKg).toFixed(1));

  const parsedHeightCm = Math.min(250, Math.max(100, Number(calcHeightCm) || profile.heightCm));
  const liveBmi = calculateBMI(currentWeightKg, parsedHeightCm);
  const bmiMeta = getBMICategory(liveBmi);
  const healthyRange = getHealthyWeightRangeKg(parsedHeightCm);

  // BMI bar position percentage across 15..40 range
  const bmiMarkerPct = Math.min(98, Math.max(2, ((liveBmi - 15) / (40 - 15)) * 100));

  const tailoredTop3 = useMemo(
    () => tailorRoutinesForProgress(profile, todayLog).slice(0, 3),
    [profile, todayLog]
  );

  const handleWeightSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const raw = parseFloat(newWeightInput);
    if (!Number.isFinite(raw) || raw <= 0) return;
    const weightKg = profile.unitSystem === 'imperial' ? lbsToKg(raw) : raw;
    if (weightKg < 25 || weightKg > 350) return;

    setLoggingWeight(true);
    try {
      await onLogWeight({
        dateKey: newDateKey || getDateKey(),
        weightKg,
        note: newNote.trim(),
      });
      setNewNote('');
    } finally {
      setLoggingWeight(false);
    }
  };

  const handleSaveBmiSettings = async (e: FormEvent) => {
    e.preventDefault();
    const rawTarget = parseFloat(calcTargetDisplay);
    const targetKg =
      profile.unitSystem === 'imperial' ? lbsToKg(rawTarget || 160) : rawTarget || 74;
    setSavingBody(true);
    try {
      await onUpdateBodyMetrics({
        heightCm: parsedHeightCm,
        targetWeightKg: Math.min(350, Math.max(25, targetKg)),
      });
    } finally {
      setSavingBody(false);
    }
  };

  // Chart SVG dimensions & scale math
  const chartW = 720;
  const chartH = 260;
  const padL = 52;
  const padR = 24;
  const padT = 24;
  const padB = 36;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const displayWeights = filteredLogs.map((l) =>
    formatShortWeight(l.weightKg, profile.unitSystem)
  );
  const displayTarget = formatShortWeight(targetWeightKg, profile.unitSystem);

  const allValues = [...displayWeights, displayTarget];
  const minVal = allValues.length > 0 ? Math.min(...allValues) : 60;
  const maxVal = allValues.length > 0 ? Math.max(...allValues) : 90;
  const paddingRange = Math.max(2, (maxVal - minVal) * 0.2);
  const yMin = Math.floor(minVal - paddingRange);
  const yMax = Math.ceil(maxVal + paddingRange);
  const ySpan = Math.max(1, yMax - yMin);

  const points = filteredLogs.map((log, i) => {
    const x =
      filteredLogs.length === 1
        ? padL + innerW / 2
        : padL + (i / (filteredLogs.length - 1)) * innerW;
    const val = formatShortWeight(log.weightKg, profile.unitSystem);
    const y = padT + innerH - ((val - yMin) / ySpan) * innerH;
    return { x, y, val, log };
  });

  const targetY = padT + innerH - ((displayTarget - yMin) / ySpan) * innerH;
  const polylinePath = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    points.length > 0
      ? `M ${points[0].x.toFixed(1)},${(padT + innerH).toFixed(1)} ` +
        points.map((p) => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') +
        ` L ${points[points.length - 1].x.toFixed(1)},${(padT + innerH).toFixed(1)} Z`
      : '';

  const activePoint =
    hoveredIdx !== null && points[hoveredIdx]
      ? points[hoveredIdx]
      : points[points.length - 1] || null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            Weight Loss & BMI Progress
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Track body weight trends, monitor BMI zones, and burn calories with routines tailored to your current pace.
          </p>
        </div>
      </div>

      {/* 4-Column Weight & BMI KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-1.5">
          <span className="text-xs text-[var(--text-muted)]">Current Weight</span>
          <div className="text-2xl font-bold font-mono-num text-[var(--text-primary)]">
            {formatWeightValue(currentWeightKg, profile.unitSystem)}
          </div>
          <span className="text-xs text-[var(--text-secondary)] block">
            Goal {formatWeightValue(targetWeightKg, profile.unitSystem)}
          </span>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-1.5">
          <span className="text-xs text-[var(--text-muted)]">Total Change</span>
          <div className="text-2xl font-bold font-mono-num flex items-center gap-1.5 text-[var(--text-primary)]">
            {deltaFromStartKg <= 0 ? (
              <ArrowDownRight className="w-5 h-5 text-[var(--success-ink)]" />
            ) : (
              <ArrowUpRight className="w-5 h-5 text-[var(--warning-ink)]" />
            )}
            <span>
              {deltaFromStartKg > 0 ? '+' : ''}
              {profile.unitSystem === 'imperial'
                ? `${kgToLbs(deltaFromStartKg)} lbs`
                : `${deltaFromStartKg} kg`}
            </span>
          </div>
          <span className="text-xs text-[var(--text-secondary)] block">
            From {formatWeightValue(startingWeightKg, profile.unitSystem)} start
          </span>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-1.5">
          <span className="text-xs text-[var(--text-muted)]">Remaining to Goal</span>
          <div className="text-2xl font-bold font-mono-num text-[var(--text-primary)]">
            {remainingToGoalKg === 0
              ? 'Target Reached'
              : formatWeightValue(remainingToGoalKg, profile.unitSystem)}
          </div>
          <span className="text-xs text-[var(--text-secondary)] block">
            {remainingToGoalKg === 0
              ? 'Maintain current caloric balance'
              : `~${Math.round(remainingToGoalKg * 7700).toLocaleString()} kcal total deficit`}
          </span>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-1.5">
          <span className="text-xs text-[var(--text-muted)]">Current BMI</span>
          <div className="text-2xl font-bold font-mono-num text-[var(--text-primary)]">
            {liveBmi.toFixed(1)}
          </div>
          <span
            className={`text-xs font-medium block ${
              bmiMeta.tone === 'success'
                ? 'text-[var(--success-ink)]'
                : bmiMeta.tone === 'warning'
                ? 'text-[var(--warning-ink)]'
                : 'text-[var(--danger-ink)]'
            }`}
          >
            {bmiMeta.label} · {parsedHeightCm} cm
          </span>
        </div>
      </section>

      {/* Main Split: Weight Chart + Check-In Form / BMI Calculator */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Weight Over Time Visual Chart */}
        <div className="lg:col-span-8 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Weight Over Time
              </h2>
              {activePoint && (
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 font-mono-num">
                  {activePoint.log.dateKey} · {activePoint.val.toFixed(1)} {unitLabel} · BMI{' '}
                  {activePoint.log.bmi.toFixed(1)}
                  {activePoint.log.note ? ` · ${activePoint.log.note}` : ''}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-subtle)]">
              {(
                [
                  { id: '14d', label: '14D' },
                  { id: '30d', label: '30D' },
                  { id: 'all', label: 'All' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChartRange(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    chartRange === tab.id
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="h-[260px] flex flex-col items-center justify-center text-center border border-dashed border-[var(--border-hairline)] rounded-xl p-6">
              <Scale className="w-8 h-8 text-[var(--text-muted)] mb-2" />
              <p className="text-sm font-medium text-[var(--text-primary)]">No weight entries yet</p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Log your first weigh-in on the right to start plotting your trend curve.
              </p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full min-w-[480px] h-auto select-none"
                role="img"
                aria-label="Weight progress line chart"
              >
                <defs>
                  <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Horizontal Grid Lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const y = padT + t * innerH;
                  const val = yMax - t * ySpan;
                  return (
                    <g key={t}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={chartW - padR}
                        y2={y}
                        stroke="var(--chart-grid)"
                        strokeWidth="1"
                      />
                      <text
                        x={padL - 8}
                        y={y + 4}
                        textAnchor="end"
                        fontSize="11"
                        fill="var(--text-muted)"
                        className="font-mono-num"
                      >
                        {val.toFixed(0)}
                      </text>
                    </g>
                  );
                })}

                {/* Target Weight Dashed Reference Line */}
                <line
                  x1={padL}
                  y1={targetY}
                  x2={chartW - padR}
                  y2={targetY}
                  stroke="var(--success-ink)"
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                />
                <text
                  x={chartW - padR}
                  y={Math.max(padT + 10, targetY - 6)}
                  textAnchor="end"
                  fontSize="10"
                  fill="var(--success-ink)"
                  className="font-mono-num"
                >
                  Goal {displayTarget.toFixed(1)} {unitLabel}
                </text>

                {/* Area Fill */}
                {areaPath && <path d={areaPath} fill="url(#weightAreaGrad)" />}

                {/* Trend Line */}
                {points.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="var(--accent-primary)"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={polylinePath}
                  />
                )}

                {/* Interactive Points & X-Axis Labels */}
                {points.map((pt, idx) => {
                  const isActive =
                    hoveredIdx === idx || (hoveredIdx === null && idx === points.length - 1);
                  const showLabel =
                    points.length <= 7 ||
                    idx === 0 ||
                    idx === points.length - 1 ||
                    idx === Math.floor(points.length / 2);

                  return (
                    <g key={pt.log.id}>
                      {showLabel && (
                        <text
                          x={pt.x}
                          y={chartH - 10}
                          textAnchor="middle"
                          fontSize="10"
                          fill="var(--text-muted)"
                          className="font-mono-num"
                        >
                          {pt.log.dateKey.slice(5)}
                        </text>
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isActive ? 6 : 4}
                        fill={isActive ? 'var(--accent-primary)' : 'var(--bg-surface)'}
                        stroke="var(--accent-primary)"
                        strokeWidth="2.5"
                        className="cursor-pointer transition-all"
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        onClick={() => setHoveredIdx(idx)}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>
          )}

          {/* Recent Weigh-In History Table */}
          {sortedLogs.length > 0 && (
            <div className="border-t border-[var(--border-hairline)] pt-4 space-y-2">
              <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
                Recent Weigh-Ins
              </h3>
              <div className="divide-y divide-[var(--border-hairline)] max-h-[220px] overflow-y-auto">
                {[...sortedLogs]
                  .reverse()
                  .slice(0, 8)
                  .map((entry) => (
                    <div
                      key={entry.id}
                      className="py-2.5 flex items-center justify-between gap-4 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 font-mono-num text-[var(--text-primary)]">
                          <span className="font-semibold">
                            {formatWeightValue(entry.weightKg, profile.unitSystem)}
                          </span>
                          <span className="text-xs text-[var(--text-muted)]">
                            · BMI {entry.bmi.toFixed(1)}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-muted)] truncate">
                          {entry.dateKey}
                          {entry.note ? ` · ${entry.note}` : ''}
                        </p>
                      </div>

                      {sortedLogs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteWeightLog(entry.id)}
                          aria-label={`Delete weight entry on ${entry.dateKey}`}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--danger-ink)] hover:bg-[var(--danger-soft)] transition-colors shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Log Weight Check-In + Interactive BMI Calculator */}
        <div className="lg:col-span-4 space-y-6">
          {/* Log Weight Form */}
          <form
            onSubmit={handleWeightSubmit}
            className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">Log Weight Check-In</h2>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs text-[var(--text-secondary)]">
                  Weight ({unitLabel})
                </span>
                <input
                  type="number"
                  step="0.1"
                  min={profile.unitSystem === 'imperial' ? 55 : 25}
                  max={profile.unitSystem === 'imperial' ? 770 : 350}
                  value={newWeightInput}
                  onChange={(e) => setNewWeightInput(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-[var(--text-secondary)]">Date</span>
                <input
                  type="date"
                  value={newDateKey}
                  max={getDateKey()}
                  onChange={(e) => setNewDateKey(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs text-[var(--text-secondary)]">Progress Note (optional)</span>
              <input
                type="text"
                maxLength={160}
                placeholder="Morning weigh-in, fasted..."
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
              />
            </label>

            <button
              type="submit"
              disabled={loggingWeight}
              className="w-full py-2.5 px-4 text-sm font-medium rounded-lg bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {loggingWeight ? 'Saving Entry...' : 'Log Weight Entry'}
            </button>
          </form>

          {/* BMI Calculator & Spectrum */}
          <form
            onSubmit={handleSaveBmiSettings}
            className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">BMI Calculator</h2>
              <span className="text-xl font-bold font-mono-num text-[var(--text-primary)]">
                {liveBmi.toFixed(1)}
              </span>
            </div>

            {/* Segmented BMI Spectrum Gauge */}
            <div className="space-y-2">
              <div className="relative h-3 rounded-full overflow-hidden flex">
                <div className="w-[14%] bg-amber-400/80" title="Underweight <18.5" />
                <div className="w-[26%] bg-emerald-500/85" title="Healthy 18.5 - 24.9" />
                <div className="w-[20%] bg-amber-500/85" title="Overweight 25 - 29.9" />
                <div className="w-[40%] bg-rose-500/85" title="Obesity 30+" />
                <div
                  className="absolute top-0 bottom-0 w-1 bg-[var(--text-primary)] ring-2 ring-[var(--bg-surface)]"
                  style={{ left: `${bmiMarkerPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono-num text-[var(--text-muted)]">
                <span>15</span>
                <span>18.5</span>
                <span>25</span>
                <span>30</span>
                <span>40</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-subtle)] space-y-1 text-xs">
              <div className="font-semibold text-[var(--text-primary)]">
                {bmiMeta.label} · Healthy Range:{' '}
                <span className="font-mono-num">
                  {formatShortWeight(healthyRange.minKg, profile.unitSystem)}–
                  {formatShortWeight(healthyRange.maxKg, profile.unitSystem)} {unitLabel}
                </span>
              </div>
              <p className="text-[var(--text-secondary)] leading-relaxed">{bmiMeta.guidance}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs text-[var(--text-secondary)]">Height (cm)</span>
                <input
                  type="number"
                  min={100}
                  max={250}
                  step={0.5}
                  value={calcHeightCm}
                  onChange={(e) => setCalcHeightCm(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-[var(--text-secondary)]">
                  Target ({unitLabel})
                </span>
                <input
                  type="number"
                  step="0.1"
                  value={calcTargetDisplay}
                  onChange={(e) => setCalcTargetDisplay(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={savingBody}
              className="w-full py-2 px-4 text-xs font-medium rounded-lg border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors disabled:opacity-60"
            >
              {savingBody ? 'Updating...' : 'Save Height & Target Weight'}
            </button>
          </form>
        </div>
      </section>

      {/* Dynamically Tailored Calorie-Burning Routines Based on Progress */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              Routines Tailored to Your Weight-Loss Progress
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Calorie burn calculated dynamically at {formatWeightValue(currentWeightKg, profile.unitSystem)} · BMI {liveBmi.toFixed(1)} ·{' '}
              {Math.max(0, profile.dailyCalorieGoal - todayLog.caloriesBurned)} kcal remaining today
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {tailoredTop3.map(({ routine, personalizedCalories, matchReason, isTopPick }) => (
            <article
              key={routine.id}
              className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] w-full bg-[var(--bg-subtle)] overflow-hidden relative">
                  {routine.imageUrl ? (
                    <img
                      src={routine.imageUrl}
                      alt={routine.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)] text-sm font-medium">
                      {routine.category.toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="p-5 space-y-2.5">
                  <div className="text-xs text-[var(--text-muted)] flex flex-wrap items-center gap-1.5">
                    {isTopPick && (
                      <>
                        <span className="font-semibold text-[var(--accent-ink)]">Best Match</span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span>{routine.durationMinutes} min</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{personalizedCalories} kcal</span>
                    <span aria-hidden="true">·</span>
                    <span>{routine.impactLevel}</span>
                  </div>

                  <h3 className="text-base font-semibold text-[var(--text-primary)]">
                    {routine.title}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {matchReason}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5">
                <button
                  type="button"
                  onClick={() => onStartRoutine(routine)}
                  className="w-full py-2.5 px-4 text-sm font-medium rounded-lg bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors inline-flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  Start Routine
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
