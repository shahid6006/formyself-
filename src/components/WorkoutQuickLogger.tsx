import React, { useEffect, useState } from 'react';
import { AlertTriangle, Minus, Plus, Timer, X } from 'lucide-react';
import type { WorkoutReps } from '../types';
import { triggerHaptic } from '../lib/timeEngine';
import { playRestTimerBeep, unlockAudio } from '../lib/audioEngine';

interface WorkoutQuickLoggerProps {
  taskId: string;
  workoutReps: WorkoutReps;
  cap: number;
  soundEnabled: boolean;
  onUpdateWorkoutRep: (
    taskId: string,
    field: keyof WorkoutReps,
    delta: number,
    cap: number
  ) => void;
}

const EXERCISES: { key: keyof WorkoutReps; label: string }[] = [
  { key: 'pushups', label: 'Push-ups' },
  { key: 'squats', label: 'Squats' },
  { key: 'situps', label: 'Sit-ups / Core' },
];

export const WorkoutQuickLogger: React.FC<WorkoutQuickLoggerProps> = ({
  taskId,
  workoutReps,
  cap,
  soundEnabled,
  onUpdateWorkoutRep,
}) => {
  const [restEndMs, setRestEndMs] = useState<number | null>(null);
  const [restTotalSec, setRestTotalSec] = useState<number>(60);
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    if (!restEndMs) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowTick(now);
      if (now >= restEndMs) {
        setRestEndMs(null);
        triggerHaptic([24, 50, 24, 50, 32]);
        if (soundEnabled) playRestTimerBeep();
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [restEndMs, soundEnabled]);

  const startRest = (seconds: number) => {
    unlockAudio();
    triggerHaptic(10);
    const now = Date.now();
    setNowTick(now);
    setRestTotalSec(seconds);
    setRestEndMs(now + seconds * 1000);
  };

  const restLeftSec = restEndMs ? Math.max(0, Math.ceil((restEndMs - nowTick) / 1000)) : 0;
  const anyCapReached =
    workoutReps.pushups >= cap || workoutReps.squats >= cap || workoutReps.situps >= cap;
  const allCapReached =
    workoutReps.pushups >= cap && workoutReps.squats >= cap && workoutReps.situps >= cap;

  return (
    <div className="mt-6 w-full border-t border-neutral-200/80 dark:border-white/[0.08] pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
          Smart Rep Logger
        </span>
        <span
          className={`inline-flex items-center gap-1 text-xs font-medium font-tabular ${
            anyCapReached
              ? 'text-orange-600 dark:text-orange-400'
              : 'text-neutral-500 dark:text-neutral-400'
          }`}
        >
          {anyCapReached && <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />}
          {allCapReached
            ? `All Caps Hit (${cap})`
            : anyCapReached
            ? `Cap Warning (${cap})`
            : `Max cap: ${cap} each`}
        </span>
      </div>

      <div className="space-y-2.5">
        {EXERCISES.map(({ key, label }) => {
          const count = workoutReps[key];
          const pct = Math.min(100, Math.round((count / cap) * 100));
          const atCap = count >= cap;

          return (
            <div key={key} className="rounded-2xl cadence-glass-inset p-3">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200">
                  {label}
                </span>
                <span
                  className={`font-tabular text-xs font-semibold ${
                    atCap
                      ? 'text-orange-600 dark:text-orange-400'
                      : 'text-neutral-950 dark:text-neutral-100'
                  }`}
                >
                  {count} / {cap}
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-white/10 overflow-hidden mb-2.5">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    atCap ? 'bg-orange-500' : 'bg-gradient-to-r from-orange-500 to-rose-500'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    onUpdateWorkoutRep(taskId, key, -5, cap);
                  }}
                  disabled={count <= 0}
                  aria-label={`Remove 5 ${label}`}
                  className="flex min-h-[36px] items-center justify-center gap-0.5 rounded-xl border border-neutral-300/70 dark:border-white/10 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-white/10 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Minus className="w-3 h-3" aria-hidden="true" />
                  5
                </button>
                {[5, 10, 25].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      triggerHaptic(count + amt >= cap ? [15, 30, 15] : 10);
                      onUpdateWorkoutRep(taskId, key, amt, cap);
                    }}
                    disabled={atCap}
                    aria-label={`Add ${amt} ${label}`}
                    className={`flex min-h-[36px] items-center justify-center gap-0.5 rounded-xl text-xs font-semibold transition-all disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed active:scale-95 ${
                      amt === 25
                        ? 'bg-orange-500/20 text-orange-700 dark:text-orange-300 hover:bg-orange-500/30'
                        : 'bg-neutral-900 dark:bg-white/12 text-white dark:text-neutral-50 hover:opacity-90'
                    }`}
                  >
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    {amt}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Offline Rest Timer (60s / 90s Web Audio Beep) */}
      <div className="mt-3 rounded-2xl cadence-glass-inset p-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 min-w-0">
          <Timer className="w-4 h-4 text-orange-500 shrink-0" aria-hidden="true" />
          {restEndMs ? (
            <span className="font-tabular font-semibold text-orange-600 dark:text-orange-400">
              Rest: {restLeftSec}s left
            </span>
          ) : (
            <span className="font-medium truncate">Rest Timer (Audio Beep)</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {restEndMs ? (
            <button
              type="button"
              onClick={() => setRestEndMs(null)}
              aria-label="Cancel rest timer"
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-neutral-200 dark:bg-white/10 px-2.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Stop
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => startRest(60)}
                className="min-h-[34px] rounded-lg bg-orange-500/15 hover:bg-orange-500/25 px-2.5 font-tabular text-xs font-semibold text-orange-700 dark:text-orange-300 cursor-pointer"
              >
                60s
              </button>
              <button
                type="button"
                onClick={() => startRest(90)}
                className="min-h-[34px] rounded-lg bg-orange-500/15 hover:bg-orange-500/25 px-2.5 font-tabular text-xs font-semibold text-orange-700 dark:text-orange-300 cursor-pointer"
              >
                90s
              </button>
            </>
          )}
        </div>
      </div>
      {restEndMs && (
        <div className="mt-1.5 h-1 w-full rounded-full bg-neutral-200 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full bg-orange-500 transition-all duration-200"
            style={{ width: `${Math.min(100, (restLeftSec / restTotalSec) * 100)}%` }}
          />
        </div>
      )}
    </div>
  );
};
