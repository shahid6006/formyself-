import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw } from 'lucide-react';
import { formatCountdown, triggerHaptic } from '../lib/timeEngine';
import { playSprintChime, unlockAudio } from '../lib/audioEngine';

interface PomodoroSprintPanelProps {
  taskId: string;
  soundEnabled: boolean;
  accentTextClass: string;
  accentBgSoftClass: string;
  durationMinutes: number;
}

type SprintPreset = '50/10' | '25/5';
type SprintPhase = 'focus' | 'break';

export const PomodoroSprintPanel: React.FC<PomodoroSprintPanelProps> = ({
  taskId,
  soundEnabled,
  accentTextClass,
  accentBgSoftClass,
  durationMinutes,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [preset, setPreset] = useState<SprintPreset>('50/10');
  const [phase, setPhase] = useState<SprintPhase>('focus');
  const [running, setRunning] = useState(false);
  const [endTimestampMs, setEndTimestampMs] = useState<number | null>(null);
  const [pausedRemainingMs, setPausedRemainingMs] = useState<number>(50 * 60_000);
  const [sprintsDone, setSprintsDone] = useState(0);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const prevTaskRef = useRef(taskId);

  const getPhaseMs = (p: SprintPreset, ph: SprintPhase) => {
    const [focusM, breakM] = p === '50/10' ? [50, 10] : [25, 5];
    return (ph === 'focus' ? focusM : breakM) * 60_000;
  };

  // Reset cleanly when switching to a different routine slot
  useEffect(() => {
    if (prevTaskRef.current !== taskId) {
      prevTaskRef.current = taskId;
      setRunning(false);
      setEndTimestampMs(null);
      setPhase('focus');
      setPausedRemainingMs(getPhaseMs(preset, 'focus'));
      setSprintsDone(0);
    }
  }, [taskId, preset]);

  useEffect(() => {
    if (!running || !endTimestampMs) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowTick(now);
      if (now >= endTimestampMs) {
        triggerHaptic([20, 40, 20]);
        if (soundEnabled) playSprintChime();
        if (phase === 'focus') {
          setSprintsDone((c) => c + 1);
          const nextMs = getPhaseMs(preset, 'break');
          setPhase('break');
          setEndTimestampMs(now + nextMs);
        } else {
          const nextMs = getPhaseMs(preset, 'focus');
          setPhase('focus');
          setEndTimestampMs(now + nextMs);
        }
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [running, endTimestampMs, phase, preset, soundEnabled]);

  const remainingMs = running && endTimestampMs
    ? Math.max(0, endTimestampMs - nowTick)
    : pausedRemainingMs;

  const totalPhaseMs = getPhaseMs(preset, phase);
  const pct = Math.max(0, Math.min(100, Math.round(((totalPhaseMs - remainingMs) / totalPhaseMs) * 100)));

  const handleToggleRun = () => {
    unlockAudio();
    triggerHaptic(10);
    if (running && endTimestampMs) {
      setPausedRemainingMs(Math.max(0, endTimestampMs - Date.now()));
      setEndTimestampMs(null);
      setRunning(false);
    } else {
      const now = Date.now();
      setNowTick(now);
      setEndTimestampMs(now + pausedRemainingMs);
      setRunning(true);
    }
  };

  const handleSwitchPreset = (nextPreset: SprintPreset) => {
    triggerHaptic(8);
    setPreset(nextPreset);
    setRunning(false);
    setEndTimestampMs(null);
    setPhase('focus');
    setPausedRemainingMs(getPhaseMs(nextPreset, 'focus'));
  };

  const handleReset = () => {
    triggerHaptic(8);
    setRunning(false);
    setEndTimestampMs(null);
    setPhase('focus');
    setPausedRemainingMs(getPhaseMs(preset, 'focus'));
  };

  const suggestedSprints = Math.max(1, Math.round(durationMinutes / (preset === '50/10' ? 60 : 30)));

  return (
    <div className="mt-5 w-full border-t border-neutral-200/80 dark:border-white/[0.08] pt-4">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Pomodoro Focus Sprints
          </span>
          {running && (
            <span className={`font-tabular text-xs font-semibold ${accentTextClass}`}>
              {phase === 'focus' ? 'Focus' : 'Break'} · {formatCountdown(remainingMs).slice(3)}
            </span>
          )}
        </div>
        <span className="inline-flex items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400 shrink-0">
          <span>{sprintsDone}/{suggestedSprints}</span>
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {expanded && (
        <div className="mt-3 rounded-2xl cadence-glass-inset p-3.5 space-y-3 animate-cadence-in">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-xl bg-neutral-200/70 dark:bg-black/50 p-1">
              {(['50/10', '25/5'] as SprintPreset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleSwitchPreset(p)}
                  className={`min-h-[30px] rounded-lg px-2.5 font-tabular text-xs font-medium transition-colors cursor-pointer ${
                    preset === p
                      ? 'bg-white dark:bg-neutral-800 text-neutral-950 dark:text-neutral-50 shadow-sm'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              {phase === 'focus' ? 'Deep Focus Sprint' : 'Short Break'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className={`font-tabular text-2xl font-semibold tracking-tight ${accentTextClass}`}>
              {formatCountdown(remainingMs).slice(3)}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleRun}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90 ${accentBgSoftClass} ${accentTextClass}`}
              >
                {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {running ? 'Pause' : 'Start'}
              </button>
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset sprint timer"
                className="flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-neutral-300/70 dark:border-white/10 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-current transition-all duration-300"
              style={{ width: `${pct}%`, color: phase === 'break' ? '#10b981' : '#6366f1' }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
