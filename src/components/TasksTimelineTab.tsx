import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  Lock,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { MISS_REASONS } from '../types';
import type {
  EvaluatedTask,
  MissReason,
  MotionPreset,
  RoutineTask,
} from '../types';
import { CATEGORY_LABELS, DEMO_PRESETS } from '../lib/defaults';
import { CATEGORY_PALETTES } from '../lib/themeAccents';
import { getStaggerStyle } from '../lib/motionDirector';
import {
  formatDuration,
  formatMinutesToHHMM,
  formatTimeShort,
  triggerHaptic,
} from '../lib/timeEngine';
import { PomodoroSprintPanel } from './PomodoroSprintPanel';

interface TasksTimelineTabProps {
  evaluated: EvaluatedTask[];
  missReasonsToday: Record<string, MissReason>;
  motionPreset: MotionPreset;
  soundEnabled: boolean;
  demoMode: boolean;
  demoMinutes: number | null;
  onSetDemoMinutes: (minutes: number | null) => void;
  onDisableDemo: () => void;
  onToggleComplete: (taskId: string, logDateKey: string) => void;
  onSetMissReason: (taskId: string, logDateKey: string, reason: MissReason | null) => void;
  onAddTask: () => void;
  onEditTask: (task: RoutineTask) => void;
  onMoveTask: (taskId: string, direction: 'up' | 'down') => void;
  onDeleteTask: (taskId: string) => void;
}

export const TasksTimelineTab: React.FC<TasksTimelineTabProps> = ({
  evaluated,
  missReasonsToday,
  motionPreset,
  soundEnabled,
  demoMode,
  demoMinutes,
  onSetDemoMinutes,
  onDisableDemo,
  onToggleComplete,
  onSetMissReason,
  onAddTask,
  onEditTask,
  onMoveTask,
  onDeleteTask,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const completedCount = evaluated.filter((e) => e.status === 'completed').length;
  const missedCount = evaluated.filter((e) => e.status === 'missed').length;
  const activeStudyOrSkills = evaluated.find(
    (e) =>
      e.status === 'active' &&
      !e.task.hasWorkoutCounter &&
      e.task.category !== 'sleep' &&
      e.durationMinutes >= 45
  );

  return (
    <div className="mx-auto max-w-3xl space-y-4 motion-push-right">
      {/* Compact Demo Time Travel Bar (ONLY visible when toggled on in Settings) */}
      {demoMode && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
              Demo Time Travel · {demoMinutes !== null ? formatMinutesToHHMM(demoMinutes) : 'Live'}
            </span>
            <button
              type="button"
              onClick={onDisableDemo}
              className="text-xs font-medium text-amber-900 dark:text-amber-200 underline underline-offset-2 cursor-pointer"
            >
              Exit Debug
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_PRESETS.map((preset) => {
              const active = demoMinutes === preset.minutes;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    onSetDemoMinutes(preset.minutes);
                  }}
                  title={preset.note}
                  className={`min-h-[34px] px-2.5 rounded-lg font-tabular text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-neutral-950'
                      : 'bg-white/80 dark:bg-black/50 text-neutral-800 dark:text-neutral-200 hover:bg-white dark:hover:bg-black'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                onSetDemoMinutes(null);
              }}
              className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                demoMinutes === null
                  ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950'
                  : 'bg-white/80 dark:bg-black/50 text-neutral-800 dark:text-neutral-200'
              }`}
            >
              Real Time
            </button>
          </div>
        </div>
      )}

      {/* Section Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-neutral-950 dark:text-neutral-50">
            Today&apos;s Schedule
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 font-tabular mt-0.5">
            {completedCount} completed · {missedCount} missed · {evaluated.length} total windows
          </p>
        </div>

        <button
          type="button"
          onClick={onAddTask}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 px-3.5 text-xs font-semibold hover:opacity-90 active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          Add Task
        </button>
      </div>

      {/* Optional Pomodoro Sprint Expander for Active Study/Skills Blocks (lives in TASKS so HOME stays isolated) */}
      {activeStudyOrSkills && (
        <div className="rounded-2xl cadence-glass px-4 pb-4">
          <PomodoroSprintPanel
            taskId={activeStudyOrSkills.task.id}
            soundEnabled={soundEnabled}
            accentTextClass={CATEGORY_PALETTES[activeStudyOrSkills.task.category].accentText}
            accentBgSoftClass={CATEGORY_PALETTES[activeStudyOrSkills.task.category].accentBgSoft}
            durationMinutes={activeStudyOrSkills.durationMinutes}
          />
        </div>
      )}

      {/* Frosted Glass Chronological Timeline List */}
      <div className="rounded-2xl cadence-glass divide-y divide-neutral-200/80 dark:divide-white/[0.06] overflow-hidden">
        {evaluated.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
              No routine windows yet
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              Tap Add Task to create your first strict time-window block.
            </p>
          </div>
        ) : (
          evaluated.map((ev, index) => {
            const { task, status } = ev;
            const isActive = status === 'active';
            const isCompleted = status === 'completed';
            const isMissed = status === 'missed';
            const isUpcoming = status === 'upcoming';
            const canToggle = isActive || (isCompleted && ev.remainingMs > 0);
            const isConfirmingDelete = confirmDeleteId === task.id;
            const palette = CATEGORY_PALETTES[task.category];
            const selectedReason = missReasonsToday[task.id] ?? null;

            return (
              <div
                key={task.id}
                style={getStaggerStyle(index, motionPreset)}
                className={`motion-stagger-item relative px-4 py-3.5 ${
                  isActive
                    ? 'bg-white/60 dark:bg-white/[0.04]'
                    : isMissed
                    ? 'grayscale-[0.55] opacity-90 animate-missed-shake'
                    : ''
                }`}
              >
                {isMissed && (
                  <span
                    aria-hidden="true"
                    className="animate-missed-stamp pointer-events-none select-none absolute right-14 top-3 z-10 rounded-md border border-red-500/50 bg-red-500/10 px-1.5 py-0.5 font-tabular text-[10px] font-bold tracking-widest text-red-600 dark:text-red-400"
                  >
                    MISSED
                  </span>
                )}

                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    disabled={!canToggle}
                    onClick={() => {
                      if (!canToggle) return;
                      triggerHaptic(isCompleted ? 10 : [12, 30, 14]);
                      onToggleComplete(task.id, ev.logDateKey);
                    }}
                    aria-label={
                      isCompleted
                        ? `${task.title} completed`
                        : isActive
                        ? `Complete ${task.title}`
                        : isMissed
                        ? `${task.title} missed and locked`
                        : `${task.title} opens at ${task.startTime}`
                    }
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all ${
                      isCompleted
                        ? 'bg-emerald-600 dark:bg-emerald-500 border-emerald-600 dark:border-emerald-500 text-white dark:text-black cursor-pointer'
                        : isActive
                        ? 'border-current bg-white/10 hover:opacity-85 cursor-pointer active:scale-95'
                        : isMissed
                        ? 'border-red-500/35 bg-red-500/10 text-red-600 dark:text-red-400 cursor-not-allowed'
                        : 'border-neutral-300 dark:border-white/15 bg-transparent text-neutral-400 dark:text-neutral-600 cursor-not-allowed'
                    }`}
                    style={isActive ? { color: palette.strokeHex } : undefined}
                  >
                    {isCompleted ? (
                      <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                    ) : isActive ? (
                      <Clock className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                      <h3 className="text-sm font-semibold text-neutral-950 dark:text-neutral-50 truncate">
                        {task.title}
                      </h3>
                      <span className="font-tabular text-xs font-medium text-neutral-600 dark:text-neutral-400 whitespace-nowrap shrink-0">
                        {task.startTime}–{task.endTime}
                      </span>
                    </div>

                    {task.subtitle && (
                      <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400 line-clamp-1">
                        {task.subtitle}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                        <span className={isActive ? `font-semibold ${palette.accentText}` : ''}>
                          {CATEGORY_LABELS[task.category]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-tabular">{formatDuration(ev.durationMinutes)}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-medium ${
                            isCompleted
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : isActive
                              ? palette.accentText
                              : isMissed
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-neutral-500 dark:text-neutral-400'
                          }`}
                        >
                          {isCompleted
                            ? `Done${ev.completedAtMs ? ` ${formatTimeShort(ev.completedAtMs)}` : ''}`
                            : isActive
                            ? 'Active Now'
                            : isMissed
                            ? 'Locked'
                            : isUpcoming
                            ? `Opens ${task.startTime}`
                            : ''}
                        </span>
                      </div>

                      <div className="flex items-center gap-0.5">
                        {isConfirmingDelete ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic(15);
                                onDeleteTask(task.id);
                                setConfirmDeleteId(null);
                              }}
                              className="min-h-[30px] px-2 rounded-lg bg-red-600 text-white text-[11px] font-medium cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[30px] px-2 rounded-lg text-neutral-500 dark:text-neutral-400 text-[11px] font-medium cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => onMoveTask(task.id, 'up')}
                              disabled={index === 0}
                              aria-label={`Move ${task.title} up`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/70 dark:hover:bg-white/10 disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed transition-colors"
                            >
                              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onMoveTask(task.id, 'down')}
                              disabled={index === evaluated.length - 1}
                              aria-label={`Move ${task.title} down`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/70 dark:hover:bg-white/10 disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed transition-colors"
                            >
                              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditTask(task)}
                              aria-label={`Edit ${task.title}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/70 dark:hover:bg-white/10 cursor-pointer transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(task.id)}
                              aria-label={`Delete ${task.title}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {isMissed && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-neutral-200/70 dark:border-white/[0.06] pt-2">
                        <span className="text-[11px] text-neutral-500 dark:text-neutral-400 mr-0.5">
                          Reason:
                        </span>
                        {MISS_REASONS.map((reason) => {
                          const active = selectedReason === reason;
                          return (
                            <button
                              key={reason}
                              type="button"
                              onClick={() => {
                                triggerHaptic(8);
                                onSetMissReason(
                                  task.id,
                                  ev.logDateKey,
                                  active ? null : reason
                                );
                              }}
                              className={`min-h-[28px] rounded-lg px-2 text-[11px] font-medium transition-colors cursor-pointer ${
                                active
                                  ? 'bg-red-600 text-white'
                                  : 'bg-neutral-200/70 dark:bg-white/[0.07] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-300/70 dark:hover:bg-white/[0.12]'
                              }`}
                            >
                              {reason}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
