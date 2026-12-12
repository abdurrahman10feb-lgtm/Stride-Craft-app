import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { kgToLbs, lbsToKg } from '../data/fitnessCatalog';
import type { UnitSystem, UserProfile } from '../types/fitness';

interface GoalsModalProps {
  isOpen: boolean;
  profile: UserProfile;
  onClose: () => void;
  onSave: (updates: {
    displayName: string;
    dailyStepGoal: number;
    dailyCalorieGoal: number;
    dailyActiveMinutesGoal: number;
    heightCm: number;
    startingWeightKg: number;
    currentWeightKg: number;
    targetWeightKg: number;
    unitSystem: UnitSystem;
  }) => Promise<void>;
}

export function GoalsModal({ isOpen, profile, onClose, onSave }: GoalsModalProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(profile.unitSystem);
  const [dailyStepGoal, setDailyStepGoal] = useState(String(profile.dailyStepGoal));
  const [dailyCalorieGoal, setDailyCalorieGoal] = useState(String(profile.dailyCalorieGoal));
  const [dailyActiveMinutesGoal, setDailyActiveMinutesGoal] = useState(
    String(profile.dailyActiveMinutesGoal)
  );
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [startingWeightDisplay, setStartingWeightDisplay] = useState(
    String(
      profile.unitSystem === 'imperial'
        ? kgToLbs(profile.startingWeightKg)
        : profile.startingWeightKg
    )
  );
  const [currentWeightDisplay, setCurrentWeightDisplay] = useState(
    String(
      profile.unitSystem === 'imperial'
        ? kgToLbs(profile.currentWeightKg)
        : profile.currentWeightKg
    )
  );
  const [targetWeightDisplay, setTargetWeightDisplay] = useState(
    String(
      profile.unitSystem === 'imperial'
        ? kgToLbs(profile.targetWeightKg)
        : profile.targetWeightKg
    )
  );
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleUnitSwitch = (nextUnit: UnitSystem) => {
    if (nextUnit === unitSystem) return;
    const convert = nextUnit === 'imperial' ? kgToLbs : lbsToKg;
    setStartingWeightDisplay(String(convert(Number(startingWeightDisplay) || 80)));
    setCurrentWeightDisplay(String(convert(Number(currentWeightDisplay) || 80)));
    setTargetWeightDisplay(String(convert(Number(targetWeightDisplay) || 74)));
    setUnitSystem(nextUnit);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const toKg = (val: number) => (unitSystem === 'imperial' ? lbsToKg(val) : val);
      await onSave({
        displayName: displayName.trim() || 'Athlete',
        dailyStepGoal: Number(dailyStepGoal) || 8000,
        dailyCalorieGoal: Number(dailyCalorieGoal) || 450,
        dailyActiveMinutesGoal: Number(dailyActiveMinutesGoal) || 45,
        heightCm: Number(heightCm) || 175,
        startingWeightKg: toKg(Number(startingWeightDisplay) || 80),
        currentWeightKg: toKg(Number(currentWeightDisplay) || 80),
        targetWeightKg: toKg(Number(targetWeightDisplay) || 74),
        unitSystem,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const weightUnitLabel = unitSystem === 'imperial' ? 'lbs' : 'kg';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goals-modal-title"
    >
      <div className="w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4">
          <h2 id="goals-modal-title" className="text-xl font-semibold text-[var(--text-primary)]">
            Goals & Body Profile
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close goals modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Athlete Name</span>
              <input
                type="text"
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
              />
            </label>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Measurement Units</span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[var(--bg-subtle)]">
                <button
                  type="button"
                  onClick={() => handleUnitSwitch('metric')}
                  className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    unitSystem === 'metric'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Metric (kg / km)
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitSwitch('imperial')}
                  className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    unitSystem === 'imperial'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Imperial (lbs / mi)
                </button>
              </div>
            </div>
          </div>

          <div className="border-t border-[var(--border-hairline)] pt-4 space-y-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Daily Targets</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="text-xs text-[var(--text-secondary)]">Step Goal</span>
                <input
                  type="number"
                  min={1000}
                  max={100000}
                  step={500}
                  value={dailyStepGoal}
                  onChange={(e) => setDailyStepGoal(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-[var(--text-secondary)]">Calorie Goal (kcal)</span>
                <input
                  type="number"
                  min={100}
                  max={10000}
                  step={50}
                  value={dailyCalorieGoal}
                  onChange={(e) => setDailyCalorieGoal(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-[var(--text-secondary)]">Active Minutes</span>
                <input
                  type="number"
                  min={5}
                  max={600}
                  step={5}
                  value={dailyActiveMinutesGoal}
                  onChange={(e) => setDailyActiveMinutesGoal(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />
              </label>
            </div>
          </div>

          <div className="border-t border-[var(--border-hairline)] pt-4 space-y-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Body & Weight Loss Targets</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="block space-y-1">
                <span className="text-xs text-[var(--text-secondary)]">Height (cm)</span>
                <input
                  type="number"
                  min={100}
                  max={250}
                  step={0.5}
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-[var(--text-secondary)]">Start ({weightUnitLabel})</span>
                <input
                  type="number"
                  min={25}
                  max={700}
                  step={0.1}
                  value={startingWeightDisplay}
                  onChange={(e) => setStartingWeightDisplay(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-[var(--text-secondary)]">Current ({weightUnitLabel})</span>
                <input
                  type="number"
                  min={25}
                  max={700}
                  step={0.1}
                  value={currentWeightDisplay}
                  onChange={(e) => setCurrentWeightDisplay(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-[var(--text-secondary)]">Goal ({weightUnitLabel})</span>
                <input
                  type="number"
                  min={25}
                  max={700}
                  step={0.1}
                  value={targetWeightDisplay}
                  onChange={(e) => setTargetWeightDisplay(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
