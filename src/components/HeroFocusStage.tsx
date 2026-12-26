import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  Eye,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
} from 'lucide-react';
import type { HeroResolution, WorkoutReps } from '../types';
import { CATEGORY_LABELS } from '../lib/defaults';
import { CATEGORY_PALETTES, getUrgencyColor } from '../lib/themeAccents';
import {
  formatClockFull,
  formatCountdown,
  formatDuration,
} from '../lib/timeEngine';
import { HoldCompleteButton } from './HoldCompleteButton';
import { WorkoutQuickLogger } from './WorkoutQuickLogger';

interface HeroFocusStageProps {
  resolution: HeroResolution;
  nowMs: number;
  workoutReps: WorkoutReps;
  soundEnabled: boolean;
  wakeLockActive: boolean;
  wakeLockSupported: boolean;
  focusLock: boolean;
  onToggleWakeLock: () => void;
  onToggleFocusLock: () => void;
  onToggleComplete: (taskId: string, logDateKey: string) => void;
  onUpdateWorkoutRep: (
    taskId: string,
    field: keyof WorkoutReps,
    delta: number,
    cap: number
  ) => void;
  onJumpToTasks: () => void;
}

export const HeroFocusStage: React.FC<HeroFocusStageProps> = ({
  resolution,
  nowMs,
  workoutReps,
  soundEnabled,
  wakeLockActive,
  wakeLockSupported,
  focusLock,
  onToggleWakeLock,
  onToggleFocusLock,
  onToggleComplete,
  onUpdateWorkoutRep,
  onJumpToTasks,
}) => {
  const { activeTask, nextTask, backgroundTask } = resolution;

  const radius = 104;
  const circumference = 2 * Math.PI * radius;

  const isActiveWindow = activeTask !== null;
  const isCompleted = activeTask?.status === 'completed';

  const isUrgent = Boolean(
    activeTask && !isCompleted && activeTask.remainingMs > 0 && activeTask.remainingMs <= 10 * 60_000
  );

  const palette = activeTask ? CATEGORY_PALETTES[activeTask.task.category] : CATEGORY_PALETTES.study;

  let ringProgress = 0;
  let countdownText = '00:00:00';
  let countdownLabel = 'Opens in';
  let strokeColor = '#64748b';
  let ringFilter = 'none';

  if (activeTask) {
    ringProgress = isCompleted ? 1 : 1 - activeTask.progress;
    countdownText = formatCountdown(activeTask.remainingMs);
    countdownLabel = isCompleted
      ? 'Window closes in'
      : isUrgent
      ? 'Closing soon'
      : 'Remaining';

    if (isCompleted) {
      strokeColor = '#10b981';
      ringFilter = 'drop-shadow(0 0 14px rgba(16, 185, 129, 0.45))';
    } else if (isUrgent) {
      strokeColor = getUrgencyColor(activeTask.remainingMs);
      ringFilter = 'drop-shadow(0 0 18px rgba(239, 68, 68, 0.65))';
    } else {
      strokeColor = palette.strokeHex;
      ringFilter = palette.ringGlow;
    }
  } else if (nextTask) {
    ringProgress = 0;
    countdownText = formatCountdown(nextTask.opensInMs);
    countdownLabel = `Opens at ${nextTask.task.startTime}`;
    strokeColor = '#64748b';
  }

  const dashOffset = circumference * (1 - Math.max(0, Math.min(1, ringProgress)));
  const innerCirc = 2 * Math.PI * 86;
  const innerOffset = innerCirc * (1 - (activeTask ? activeTask.progress : 0));

  const cap = activeTask?.task.workoutCap ?? 100;
  // STRICT: conditional workout counter ONLY during active workout blocks
  const showWorkoutWidget = Boolean(
    !focusLock && activeTask && activeTask.task.hasWorkoutCounter
  );

  // Task key triggers smooth directional Push/Morph slide on task-to-task switch
  const taskMorphKey = activeTask?.task.id ?? 'open-buffer';

  return (
    <section
      key={taskMorphKey}
      aria-label="Current Active Routine Window"
      className={`motion-push-right mx-auto flex w-full max-w-lg flex-col items-center justify-center rounded-3xl cadence-glass p-6 sm:p-8 ${
        focusLock ? 'min-h-[calc(100dvh-2.5rem)] justify-between py-8' : ''
      }`}
    >
      {/* Top 1-Line Window Metadata + Wake Lock + Focus Lock */}
      <div className="flex w-full items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
        <div className="flex items-center gap-2 min-w-0 truncate">
          {activeTask ? (
            <>
              <span className={`font-semibold ${isUrgent ? 'text-red-500' : palette.accentText}`}>
                {CATEGORY_LABELS[activeTask.task.category]}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-tabular">
                {activeTask.task.startTime}–{activeTask.task.endTime}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-tabular">{formatDuration(activeTask.durationMinutes)}</span>
            </>
          ) : (
            <span className="font-medium text-neutral-700 dark:text-neutral-300">
              Buffer Window
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {wakeLockSupported && (
            <button
              type="button"
              onClick={onToggleWakeLock}
              title={wakeLockActive ? 'Screen kept awake' : 'Keep screen awake'}
              aria-label={wakeLockActive ? 'Disable Keep Screen Awake' : 'Enable Keep Screen Awake'}
              className={`inline-flex min-h-[32px] items-center gap-1 rounded-xl px-2 text-[11px] font-medium transition-colors cursor-pointer ${
                wakeLockActive
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-white/10'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{wakeLockActive ? 'Awake' : 'Wake'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleFocusLock}
            title={focusLock ? 'Exit Focus Lock' : 'Focus Lock desk clock'}
            aria-label={focusLock ? 'Exit Focus Lock' : 'Enter Focus Lock'}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-200/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            {focusLock ? (
              <Minimize2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Prominent Desk Clock in Focus Lock Mode */}
      {focusLock && (
        <div className="mt-2 font-tabular text-xl font-semibold tracking-tight text-neutral-600 dark:text-neutral-300">
          {formatClockFull(nowMs)}
        </div>
      )}

      {/* Single Active Task Heading */}
      <div className="mt-4 text-center max-w-md">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-950 dark:text-neutral-50 [text-wrap:balance]">
          {activeTask
            ? activeTask.task.title
            : nextTask
            ? 'Open Buffer'
            : 'No Active Window'}
        </h1>
        {!focusLock && activeTask?.task.subtitle && (
          <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            {activeTask.task.subtitle}
          </p>
        )}
      </div>

      {/* Precision Multi-Ring Inline SVG Countdown Timer */}
      <div
        className={`relative my-7 flex items-center justify-center animate-ring-launch ${
          isUrgent ? 'animate-urgency-pulse' : ''
        }`}
      >
        <svg
          viewBox="0 0 260 260"
          className={
            focusLock
              ? 'w-[280px] h-[280px] sm:w-[310px] sm:h-[310px]'
              : 'w-[250px] h-[250px] sm:w-[272px] sm:h-[272px]'
          }
          style={{ filter: ringFilter }}
          role="img"
          aria-label={`${countdownLabel}: ${countdownText}`}
        >
          {/* Layer 1: Outer orbital dashed halo slowly rotating when active */}
          <g className={isActiveWindow && !isCompleted ? 'animate-orbit-slow' : ''}>
            <circle
              cx="130"
              cy="130"
              r="123"
              fill="none"
              strokeWidth="1.25"
              strokeDasharray="3 13"
              className="stroke-neutral-300/90 dark:stroke-white/15"
            />
            {isActiveWindow && (
              <circle cx="130" cy="7" r="3" fill={strokeColor} opacity="0.85" />
            )}
          </g>

          {/* Layer 2: Precision 24-hour dial ticks */}
          {Array.from({ length: 24 }).map((_, i) => {
            const angle = (i * 15 * Math.PI) / 180;
            const inner = i % 6 === 0 ? 113 : 115;
            const outer = 119;
            return (
              <line
                key={i}
                x1={130 + Math.cos(angle) * inner}
                y1={130 + Math.sin(angle) * inner}
                x2={130 + Math.cos(angle) * outer}
                y2={130 + Math.sin(angle) * outer}
                strokeWidth={i % 6 === 0 ? 2 : 1}
                className="stroke-neutral-300 dark:stroke-white/18"
              />
            );
          })}

          {/* Layer 3: Main countdown track + remaining arc */}
          <circle
            cx="130"
            cy="130"
            r={radius}
            fill="none"
            strokeWidth="12"
            className="stroke-neutral-200 dark:stroke-white/10"
          />
          <circle
            cx="130"
            cy="130"
            r={radius}
            fill="none"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            stroke={strokeColor}
            transform="rotate(-90 130 130)"
            className="transition-[stroke-dashoffset,stroke] duration-700 ease-out"
          />

          {/* Layer 4: Inner elapsed progress hairline ring */}
          <circle
            cx="130"
            cy="130"
            r="86"
            fill="none"
            strokeWidth="2"
            className="stroke-neutral-200/70 dark:stroke-white/[0.06]"
          />
          {activeTask && (
            <circle
              cx="130"
              cy="130"
              r="86"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray={innerCirc}
              strokeDashoffset={innerOffset}
              stroke={strokeColor}
              opacity="0.45"
              transform="rotate(-90 130 130)"
              className="transition-[stroke-dashoffset,stroke] duration-700 ease-out"
            />
          )}
        </svg>

        {/* Tabular Center Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-medium ${
              isUrgent
                ? 'text-red-500 dark:text-red-400'
                : 'text-neutral-500 dark:text-neutral-400'
            }`}
          >
            {isUrgent && <AlertTriangle className="w-3 h-3" aria-hidden="true" />}
            {isCompleted ? (
              <>
                <Check className="w-3 h-3 text-emerald-500" aria-hidden="true" />
                Completed
              </>
            ) : (
              countdownLabel
            )}
          </span>
          <span className="mt-1 font-tabular text-3xl sm:text-[38px] font-semibold tracking-tight text-neutral-950 dark:text-neutral-50 leading-none">
            {countdownText}
          </span>
          {activeTask ? (
            <span className="mt-2 inline-flex items-center gap-1.5 font-tabular text-xs text-neutral-500 dark:text-neutral-400">
              {isUrgent ? (
                <span className="text-red-500 dark:text-red-400 font-medium">Final 10 min</span>
              ) : (
                <>
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  <span>{Math.round(activeTask.progress * 100)}% elapsed</span>
                </>
              )}
            </span>
          ) : nextTask ? (
            <span className="mt-2 text-xs text-neutral-500 dark:text-neutral-400 font-tabular">
              Starts {nextTask.task.startTime}
            </span>
          ) : null}
        </div>
      </div>

      {/* Subtle overnight ambient context (only when Wake-Up Check-in overrides Sleep) */}
      {!focusLock && backgroundTask && (
        <div className="mb-4 flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
          <Moon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="font-tabular">
            {backgroundTask.task.title} ({backgroundTask.task.startTime}–{backgroundTask.task.endTime})
          </span>
        </div>
      )}

      {/* Hold-to-Complete 1.5s Control */}
      <div className="w-full max-w-sm">
        {isActiveWindow && activeTask ? (
          <HoldCompleteButton
            isCompleted={isCompleted}
            completedAtMs={activeTask.completedAtMs}
            accentHex={palette.strokeHex}
            soundEnabled={soundEnabled}
            isUrgent={isUrgent}
            onComplete={() => onToggleComplete(activeTask.task.id, activeTask.logDateKey)}
            onUndo={() => onToggleComplete(activeTask.task.id, activeTask.logDateKey)}
          />
        ) : nextTask ? (
          <button
            type="button"
            disabled
            className="w-full min-h-[58px] px-5 py-3.5 rounded-2xl flex items-center justify-center gap-2 text-sm font-medium cadence-glass-inset text-neutral-600 dark:text-neutral-400 cursor-not-allowed"
          >
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>Opens at {nextTask.task.startTime}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onJumpToTasks}
            className="w-full min-h-[58px] px-5 py-3.5 rounded-2xl flex items-center justify-center gap-2 text-sm font-semibold bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 cursor-pointer"
          >
            Open Schedule
          </button>
        )}
      </div>

      {/* Conditional Workout Rep Counter (ONLY rendered during workout blocks) */}
      {showWorkoutWidget && activeTask && (
        <WorkoutQuickLogger
          taskId={activeTask.task.id}
          workoutReps={workoutReps}
          cap={cap}
          soundEnabled={soundEnabled}
          onUpdateWorkoutRep={onUpdateWorkoutRep}
        />
      )}

      {/* 1-Line Next-Slot Preview (strictly 1 clean line) */}
      {nextTask && (
        <div className="mt-6 flex w-full items-center justify-between gap-3 border-t border-neutral-200/80 dark:border-white/[0.08] pt-4 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <ArrowRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" aria-hidden="true" />
            <span className="text-neutral-500 dark:text-neutral-400 shrink-0">Next</span>
            <span className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
              {nextTask.task.title}
            </span>
          </div>
          <span className="font-tabular text-neutral-500 dark:text-neutral-400 whitespace-nowrap shrink-0">
            {nextTask.task.startTime}
          </span>
        </div>
      )}
    </section>
  );
};
