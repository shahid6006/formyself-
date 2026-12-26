import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  ImageDown,
  Lock,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { DayLog, MotionPreset, RoutineTask } from '../types';
import { getStaggerStyle } from '../lib/motionDirector';
import {
  computeAnalytics,
  formatTimeShort,
  getLast30DateKeys,
  parseDateKey,
  summarizeDay,
  triggerHaptic,
} from '../lib/timeEngine';

interface RecordTabProps {
  todayKey: string;
  nowMs: number;
  tasks: RoutineTask[];
  logs: Record<string, DayLog>;
  motionPreset: MotionPreset;
  onExportReportCard: () => void;
}

export const RecordTab: React.FC<RecordTabProps> = ({
  todayKey,
  nowMs,
  tasks,
  logs,
  motionPreset,
  onExportReportCard,
}) => {
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);

  const dateKeys = useMemo(() => getLast30DateKeys(todayKey), [todayKey]);

  const summaries = useMemo(
    () => dateKeys.map((key) => summarizeDay(key, todayKey, tasks, logs, nowMs)),
    [dateKeys, todayKey, tasks, logs, nowMs]
  );

  const analytics = useMemo(
    () => computeAnalytics(todayKey, tasks, logs, nowMs),
    [todayKey, tasks, logs, nowMs]
  );

  const todaySummary = summaries[summaries.length - 1];
  const selectedSummary =
    summaries.find((s) => s.dateKey === selectedDateKey) ?? todaySummary;

  const r = 28;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - (todaySummary?.percentage ?? 0) / 100);

  const selectedLog = logs[selectedSummary.dateKey];
  const workoutEntries = Object.entries(selectedLog?.workoutReps ?? {}).filter(
    ([, reps]) => reps && (reps.pushups > 0 || reps.squats > 0 || reps.situps > 0)
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6 motion-push-right">
      {/* Today's Discipline Summary + 1-Tap PNG Export */}
      <section
        aria-label="Today's completion summary"
        style={getStaggerStyle(0, motionPreset)}
        className="motion-stagger-item flex flex-wrap items-center justify-between gap-4 rounded-2xl cadence-glass p-4 sm:p-5"
      >
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
            <svg viewBox="0 0 68 68" className="h-16 w-16">
              <circle
                cx="34"
                cy="34"
                r={r}
                fill="none"
                strokeWidth="5.5"
                className="stroke-neutral-200 dark:stroke-white/10"
              />
              <circle
                cx="34"
                cy="34"
                r={r}
                fill="none"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={offset}
                transform="rotate(-90 34 34)"
                className="stroke-indigo-500 dark:stroke-cyan-400 transition-[stroke-dashoffset] duration-500 ease-out"
              />
            </svg>
            <span className="absolute font-tabular text-sm font-semibold text-neutral-950 dark:text-neutral-50">
              {todaySummary?.percentage ?? 0}%
            </span>
          </div>

          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-tight text-neutral-950 dark:text-neutral-50">
              Record &amp; 30-Day Analytics
            </h2>
            <p className="mt-0.5 font-tabular text-xs text-neutral-500 dark:text-neutral-400">
              {todaySummary?.completedCount ?? 0} done · {todaySummary?.missedCount ?? 0} missed ·{' '}
              {todaySummary?.upcomingCount ?? 0} upcoming
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(12);
            onExportReportCard();
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 px-3.5 text-xs font-semibold hover:opacity-90 active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
          Export Report (PNG)
        </button>
      </section>

      {/* Weekly / 30-Day Consistency Analytics Card */}
      <section
        aria-label="Consistency analytics"
        style={getStaggerStyle(1, motionPreset)}
        className="motion-stagger-item rounded-2xl cadence-glass p-4 sm:p-5 space-y-4"
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl cadence-glass-inset p-3">
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Last 7 Days</div>
            <div className="mt-1 font-tabular text-xl font-semibold text-indigo-600 dark:text-indigo-400">
              {analytics.score7d}%
            </div>
          </div>
          <div className="rounded-xl cadence-glass-inset p-3">
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Last 30 Days</div>
            <div className="mt-1 font-tabular text-xl font-semibold text-cyan-600 dark:text-cyan-400">
              {analytics.score30d}%
            </div>
          </div>
          <div className="rounded-xl cadence-glass-inset p-3">
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Current Streak</div>
            <div className="mt-1 font-tabular text-xl font-semibold text-amber-600 dark:text-amber-400">
              {analytics.currentStreak}d
            </div>
          </div>
          <div className="rounded-xl cadence-glass-inset p-3">
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Best Streak</div>
            <div className="mt-1 font-tabular text-xl font-semibold text-emerald-600 dark:text-emerald-400">
              {analytics.bestStreak}d
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="flex items-center justify-between gap-2 rounded-xl cadence-glass-inset px-3 py-2.5">
            <span className="inline-flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 shrink-0">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              Strongest
            </span>
            <span className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
              {analytics.strongestSlot
                ? `${analytics.strongestSlot.title} (${analytics.strongestSlot.pct}%)`
                : 'No logs yet'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl cadence-glass-inset px-3 py-2.5">
            <span className="inline-flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 shrink-0">
              <TrendingDown className="w-3.5 h-3.5 text-rose-500" aria-hidden="true" />
              Weakest
            </span>
            <span className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
              {analytics.weakestSlot
                ? `${analytics.weakestSlot.title} (${analytics.weakestSlot.pct}%)`
                : 'No logs yet'}
            </span>
          </div>
        </div>

        {analytics.missReasonBreakdown.length > 0 && (
          <div className="border-t border-neutral-200/70 dark:border-white/[0.06] pt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="font-medium text-neutral-600 dark:text-neutral-300">
              Miss reasons (30d):
            </span>
            {analytics.missReasonBreakdown.map((item, idx) => (
              <span key={item.reason} className="font-tabular text-neutral-500 dark:text-neutral-400">
                {idx > 0 && <span className="mr-3" aria-hidden="true">·</span>}
                <span className="text-rose-600 dark:text-rose-400 font-medium">{item.reason}</span>{' '}
                {item.count}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* 30-Day Rolling History with Crisp Inline SVG Heatmap Tiles */}
      <section
        aria-label="30-day rolling history"
        style={getStaggerStyle(2, motionPreset)}
        className="motion-stagger-item space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-neutral-500 dark:text-neutral-400" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-neutral-950 dark:text-neutral-50">
              30-Day Heatmap
            </h3>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
            <span>Less</span>
            <span className="h-2.5 w-2.5 rounded-sm bg-neutral-200 dark:bg-white/10" />
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500/45" />
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            <span>More</span>
          </div>
        </div>

        <div className="rounded-2xl cadence-glass p-4">
          <div className="grid grid-cols-6 sm:grid-cols-10 gap-2">
            {summaries.map((s) => {
              const isSelected = s.dateKey === selectedSummary.dateKey;
              const isToday = s.dateKey === todayKey;
              const dayNum = parseDateKey(s.dateKey).getDate();

              const fillHex =
                s.completedCount > 0 && s.percentage >= 80
                  ? '#10b981'
                  : s.percentage >= 50
                  ? '#f59e0b'
                  : s.completedCount > 0
                  ? 'rgba(245, 158, 11, 0.35)'
                  : 'transparent';

              const textClass =
                s.completedCount > 0 && s.percentage >= 80
                  ? 'text-white dark:text-neutral-950'
                  : s.percentage >= 50
                  ? 'text-neutral-950'
                  : 'text-neutral-600 dark:text-neutral-300';

              return (
                <button
                  key={s.dateKey}
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    setSelectedDateKey(s.dateKey);
                  }}
                  aria-label={`${s.dateKey}: ${s.completedCount} completed, ${s.missedCount} missed (${s.percentage}%)`}
                  title={`${s.dateKey}: ${s.percentage}%`}
                  className={`relative flex aspect-square min-h-[42px] items-center justify-center rounded-xl transition-transform active:scale-95 cursor-pointer ${
                    isSelected
                      ? 'ring-2 ring-neutral-950 dark:ring-white ring-offset-2 ring-offset-white dark:ring-offset-black'
                      : isToday
                      ? 'ring-1 ring-indigo-500 dark:ring-cyan-400'
                      : ''
                  }`}
                >
                  {/* Inline SVG heatmap tile */}
                  <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
                    <rect
                      x="0.5"
                      y="0.5"
                      width="39"
                      height="39"
                      rx="10"
                      className="fill-neutral-200/80 dark:fill-white/[0.06] stroke-neutral-300/60 dark:stroke-white/[0.06]"
                      strokeWidth="1"
                    />
                    {fillHex !== 'transparent' && (
                      <rect
                        x="1"
                        y={Math.max(1, 39 - (38 * Math.max(20, s.percentage)) / 100)}
                        width="38"
                        height={Math.max(6, (38 * Math.max(20, s.percentage)) / 100)}
                        rx="9"
                        fill={fillHex}
                      />
                    )}
                  </svg>
                  <span className={`absolute font-tabular text-xs font-semibold ${textClass}`}>
                    {dayNum}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Day Inspector */}
          <div className="mt-4 border-t border-neutral-200/80 dark:border-white/[0.08] pt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <div>
                <h4 className="text-sm font-semibold text-neutral-950 dark:text-neutral-50">
                  {selectedSummary.dateKey === todayKey
                    ? 'Today'
                    : parseDateKey(selectedSummary.dateKey).toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                </h4>
                <p className="font-tabular text-xs text-neutral-500 dark:text-neutral-400">
                  {selectedSummary.completedCount} completed · {selectedSummary.missedCount} missed ·{' '}
                  {selectedSummary.percentage}%
                </p>
              </div>
              <span className="font-tabular text-xs text-neutral-400 dark:text-neutral-500">
                {selectedSummary.dateKey}
              </span>
            </div>

            {workoutEntries.length > 0 && (
              <div className="mb-3 rounded-xl cadence-glass-inset p-3">
                <div className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Workout Reps Logged
                </div>
                <div className="space-y-1 text-xs font-tabular text-neutral-600 dark:text-neutral-400">
                  {workoutEntries.map(([taskId, reps]) => {
                    const label = tasks.find((t) => t.id === taskId)?.title ?? 'Workout';
                    return (
                      <div key={taskId} className="flex flex-wrap justify-between gap-2">
                        <span className="text-neutral-800 dark:text-neutral-200">{label}</span>
                        <span>
                          {reps.pushups} Push · {reps.squats} Squat · {reps.situps} Core
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
              {selectedSummary.evaluatedTasks.map((ev) => {
                const isDone = ev.status === 'completed';
                const isMissed = ev.status === 'missed';
                const reason = selectedLog?.missReasons?.[ev.task.id];
                return (
                  <div
                    key={ev.task.id}
                    className="flex items-center justify-between gap-2 py-1 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isDone ? (
                        <Check
                          className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                          aria-hidden="true"
                        />
                      ) : isMissed ? (
                        <Lock
                          className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="h-3.5 w-3.5 shrink-0 text-center text-neutral-400">–</span>
                      )}
                      <span
                        className={`truncate ${
                          isDone
                            ? 'text-neutral-900 dark:text-neutral-100'
                            : 'text-neutral-500 dark:text-neutral-400'
                        }`}
                      >
                        {ev.task.title}
                      </span>
                      {isMissed && reason && (
                        <span className="text-[11px] text-rose-600 dark:text-rose-400 shrink-0">
                          · {reason}
                        </span>
                      )}
                    </div>
                    <span className="font-tabular text-[11px] text-neutral-500 dark:text-neutral-400 whitespace-nowrap shrink-0">
                      {isDone && ev.completedAtMs
                        ? `Done ${formatTimeShort(ev.completedAtMs)}`
                        : isMissed
                        ? 'Missed'
                        : ev.status === 'active'
                        ? 'Active'
                        : ev.task.startTime}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
