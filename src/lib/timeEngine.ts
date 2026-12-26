import type { DayLog, EvaluatedTask, HeroResolution, RoutineTask, TaskStatus } from '../types';

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function addDaysToKey(dateKey: string, delta: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return formatDateKey(d);
}

export function parseHHMM(hhmm: string): { hours: number; minutes: number; totalMinutes: number } {
  const [hStr, mStr] = hhmm.split(':');
  const hours = Math.max(0, Math.min(23, Number(hStr) || 0));
  const minutes = Math.max(0, Math.min(59, Number(mStr) || 0));
  return { hours, minutes, totalMinutes: hours * 60 + minutes };
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const norm = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(norm / 60))}:${pad2(norm % 60)}`;
}

export function formatCountdown(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`;
}

export function formatDuration(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}

export function formatTimeShort(ms: number): string {
  const d = new Date(ms);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatClockFull(ms: number): string {
  const d = new Date(ms);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

export function formatDateReadable(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function getDurationMinutes(startTime: string, endTime: string): number {
  const s = parseHHMM(startTime).totalMinutes;
  const e = parseHHMM(endTime).totalMinutes;
  if (e > s) return e - s;
  return 1440 - s + e;
}

/**
 * Returns the effective timestamp `nowMs`, optionally shifted to a chosen local HH:MM
 * when Demo Time Travel debug mode is active.
 */
export function getEffectiveNowMs(realNowMs: number, demoMode: boolean, demoMinutes: number | null): number {
  if (!demoMode || demoMinutes === null) return realNowMs;
  const d = new Date(realNowMs);
  d.setHours(Math.floor(demoMinutes / 60), demoMinutes % 60, d.getSeconds(), 0);
  return d.getTime();
}

/**
 * Resolves exact [windowStartMs, windowEndMs] and strict status for a single task
 * relative to `nowMs`, handling midnight-spanning slots (like Sleep 22:00–06:00).
 */
export function evaluateTask(
  task: RoutineTask,
  nowMs: number,
  logs: Record<string, DayLog>,
  referenceDateKey?: string
): EvaluatedTask {
  const nowDate = new Date(nowMs);
  const baseDateKey = referenceDateKey ?? formatDateKey(nowDate);
  const baseMidnight = parseDateKey(baseDateKey).getTime();

  const start = parseHHMM(task.startTime);
  const end = parseHHMM(task.endTime);
  const spansMidnight = end.totalMinutes <= start.totalMinutes;
  const durationMinutes = getDurationMinutes(task.startTime, task.endTime);

  let windowStartMs = baseMidnight + start.totalMinutes * 60_000;
  let windowEndMs = spansMidnight
    ? baseMidnight + (end.totalMinutes + 1440) * 60_000
    : baseMidnight + end.totalMinutes * 60_000;

  let logDateKey = baseDateKey;

  // For overnight tasks evaluated live (e.g. checking Sleep 22:00–06:00 at 01:30 AM or 05:30 AM),
  // if current time is before today's endTime (06:00), the active overnight window started yesterday at 22:00.
  if (spansMidnight && !referenceDateKey) {
    const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
    if (nowMinutes < end.totalMinutes) {
      windowStartMs -= 1440 * 60_000;
      windowEndMs -= 1440 * 60_000;
      logDateKey = addDaysToKey(baseDateKey, -1);
    }
  }

  const completedAtMs = logs[logDateKey]?.completedIds?.[task.id] ?? null;
  const isCompleted = typeof completedAtMs === 'number';

  let status: TaskStatus;
  if (isCompleted) {
    status = 'completed';
  } else if (nowMs >= windowStartMs && nowMs < windowEndMs) {
    status = 'active';
  } else if (nowMs >= windowEndMs) {
    status = 'missed';
  } else {
    status = 'upcoming';
  }

  const totalWindowMs = Math.max(1, windowEndMs - windowStartMs);
  const progress =
    nowMs < windowStartMs
      ? 0
      : nowMs >= windowEndMs
      ? 1
      : Math.min(1, Math.max(0, (nowMs - windowStartMs) / totalWindowMs));

  const remainingMs = status === 'active' || (isCompleted && nowMs < windowEndMs)
    ? Math.max(0, windowEndMs - nowMs)
    : 0;
  const opensInMs = nowMs < windowStartMs ? Math.max(0, windowStartMs - nowMs) : 0;

  return {
    task,
    status,
    windowStartMs,
    windowEndMs,
    durationMinutes,
    completedAtMs,
    progress,
    remainingMs,
    opensInMs,
    spansMidnight,
    logDateKey,
  };
}

/**
 * Evaluates all tasks for the live day view, ordered cleanly by user order or schedule start.
 */
export function evaluateScheduleForNow(
  tasks: RoutineTask[],
  nowMs: number,
  logs: Record<string, DayLog>
): EvaluatedTask[] {
  return [...tasks]
    .sort((a, b) => a.order - b.order)
    .map((task) => evaluateTask(task, nowMs, logs));
}

/**
 * Determines the hero focus task, optional background overnight task, next upcoming task,
 * and most recent missed task for buffer windows (e.g., 20:00–21:00).
 */
export function resolveHero(evaluated: EvaluatedTask[], nowMs: number): HeroResolution {
  const insideWindow = evaluated.filter(
    (ev) => nowMs >= ev.windowStartMs && nowMs < ev.windowEndMs
  );

  let activeTask: EvaluatedTask | null = null;
  let backgroundTask: EvaluatedTask | null = null;

  if (insideWindow.length > 0) {
    // Prefer check-in override (e.g., Wake-Up Check-in 05:00–06:00 over Sleep 22:00–06:00)
    const override = insideWindow.find((ev) => ev.task.isCheckInOverride);
    if (override) {
      activeTask = override;
      backgroundTask = insideWindow.find((ev) => ev.task.id !== override.task.id) ?? null;
    } else {
      // Otherwise prefer non-sleep or shortest window
      const sorted = [...insideWindow].sort((a, b) => {
        if (a.task.category !== 'sleep' && b.task.category === 'sleep') return -1;
        if (a.task.category === 'sleep' && b.task.category !== 'sleep') return 1;
        return a.durationMinutes - b.durationMinutes;
      });
      activeTask = sorted[0];
      backgroundTask = sorted[1] ?? null;
    }
  }

  // Next upcoming window (strictly starts after nowMs)
  const upcomingSorted = evaluated
    .filter((ev) => ev.windowStartMs > nowMs)
    .sort((a, b) => a.windowStartMs - b.windowStartMs);

  let nextTask: EvaluatedTask | null = upcomingSorted[0] ?? null;

  // If no upcoming window remains today, wrap around to tomorrow's earliest task
  if (!nextTask && evaluated.length > 0) {
    const earliest = [...evaluated].sort(
      (a, b) => parseHHMM(a.task.startTime).totalMinutes - parseHHMM(b.task.startTime).totalMinutes
    )[0];
    if (earliest) {
      const start = parseHHMM(earliest.task.startTime);
      const nextMidnight = parseDateKey(addDaysToKey(formatDateKey(new Date(nowMs)), 1)).getTime();
      const nextStart = nextMidnight + start.totalMinutes * 60_000;
      nextTask = {
        ...earliest,
        status: 'upcoming',
        windowStartMs: nextStart,
        windowEndMs: nextStart + earliest.durationMinutes * 60_000,
        opensInMs: Math.max(0, nextStart - nowMs),
        progress: 0,
        remainingMs: 0,
      };
    }
  }

  const missedSorted = evaluated
    .filter((ev) => ev.status === 'missed')
    .sort((a, b) => b.windowEndMs - a.windowEndMs);

  return {
    activeTask,
    nextTask,
    backgroundTask,
    lastMissedTask: missedSorted[0] ?? null,
  };
}

/**
 * Generates the rolling 30-day list of date keys ending on `todayKey`.
 */
export function getLast30DateKeys(todayKey: string): string[] {
  const keys: string[] = [];
  for (let i = 29; i >= 0; i--) {
    keys.push(addDaysToKey(todayKey, -i));
  }
  return keys;
}

export interface DaySummary {
  dateKey: string;
  totalTasks: number;
  completedCount: number;
  missedCount: number;
  upcomingCount: number;
  activeCount: number;
  percentage: number;
  hasActivity: boolean;
  evaluatedTasks: EvaluatedTask[];
}

export function summarizeDay(
  dateKey: string,
  todayKey: string,
  tasks: RoutineTask[],
  logs: Record<string, DayLog>,
  nowMs: number
): DaySummary {
  const isToday = dateKey === todayKey;
  const log = logs[dateKey];
  const hasLog = !!log && (
    Object.keys(log.completedIds || {}).length > 0 ||
    Object.keys(log.checklistChecked || {}).some((k) => log.checklistChecked[k]) ||
    Object.keys(log.workoutReps || {}).some((k) => {
      const r = log.workoutReps[k];
      return r && (r.pushups > 0 || r.squats > 0 || r.situps > 0);
    })
  );

  const sortedTasks = [...tasks].sort((a, b) => a.order - b.order);

  const evaluatedTasks = sortedTasks.map((task) => {
    if (isToday) {
      return evaluateTask(task, nowMs, logs);
    }
    const completedAtMs = log?.completedIds?.[task.id] ?? null;
    const isPast = dateKey < todayKey;
    const status: TaskStatus =
      typeof completedAtMs === 'number' ? 'completed' : isPast ? 'missed' : 'upcoming';
    return {
      task,
      status,
      windowStartMs: parseDateKey(dateKey).getTime(),
      windowEndMs: parseDateKey(dateKey).getTime() + getDurationMinutes(task.startTime, task.endTime) * 60_000,
      durationMinutes: getDurationMinutes(task.startTime, task.endTime),
      completedAtMs,
      progress: status === 'completed' || status === 'missed' ? 1 : 0,
      remainingMs: 0,
      opensInMs: 0,
      spansMidnight: parseHHMM(task.endTime).totalMinutes <= parseHHMM(task.startTime).totalMinutes,
      logDateKey: dateKey,
    };
  });

  const completedCount = evaluatedTasks.filter((e) => e.status === 'completed').length;
  const missedCount = evaluatedTasks.filter((e) => e.status === 'missed').length;
  const upcomingCount = evaluatedTasks.filter((e) => e.status === 'upcoming').length;
  const activeCount = evaluatedTasks.filter((e) => e.status === 'active').length;
  const totalTasks = evaluatedTasks.length;

  const percentage = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  return {
    dateKey,
    totalTasks,
    completedCount,
    missedCount,
    upcomingCount,
    activeCount,
    percentage,
    hasActivity: hasLog,
    evaluatedTasks,
  };
}

/**
 * Computes consecutive streak ending today (or yesterday if today is still in progress)
 * where at least 60% of routine windows were completed.
 */
export function computeStreak(
  todayKey: string,
  tasks: RoutineTask[],
  logs: Record<string, DayLog>
): number {
  if (tasks.length === 0) return 0;
  const threshold = Math.max(1, Math.ceil(tasks.length * 0.6));

  let streak = 0;
  const todayCompleted = Object.keys(logs[todayKey]?.completedIds || {}).length;
  let cursor = todayCompleted >= threshold ? 0 : -1;

  for (let i = 0; i < 30; i++) {
    const key = addDaysToKey(todayKey, cursor - i);
    const done = Object.keys(logs[key]?.completedIds || {}).length;
    if (done >= threshold) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

export interface SlotStat {
  taskId: string;
  title: string;
  completed: number;
  eligible: number;
  pct: number;
}

export interface RoutineAnalytics {
  score7d: number;
  score30d: number;
  currentStreak: number;
  bestStreak: number;
  strongestSlot: SlotStat | null;
  weakestSlot: SlotStat | null;
  missReasonBreakdown: { reason: string; count: number }[];
  topMissReason: { reason: string; count: number } | null;
  activeDaysTracked: number;
}

/**
 * Computes weekly (7d) vs monthly (30d) Discipline Score, Best vs Current Streak,
 * Strongest & Weakest slot completion rates, and Miss-Reason frequency.
 */
export function computeAnalytics(
  todayKey: string,
  tasks: RoutineTask[],
  logs: Record<string, DayLog>,
  nowMs: number
): RoutineAnalytics {
  const keys30 = getLast30DateKeys(todayKey);
  const keys7Set = new Set(keys30.slice(-7));
  const threshold = Math.max(1, Math.ceil(tasks.length * 0.6));

  let done7 = 0;
  let eligible7 = 0;
  let done30 = 0;
  let eligible30 = 0;
  let activeDaysTracked = 0;

  let runningStreak = 0;
  let bestStreak = 0;

  const slotMap = new Map<string, { title: string; completed: number; eligible: number }>();
  for (const t of tasks) {
    slotMap.set(t.id, { title: t.title, completed: 0, eligible: 0 });
  }

  const reasonCounts: Record<string, number> = {};

  for (const key of keys30) {
    const log = logs[key];
    const hasData =
      !!log &&
      (Object.keys(log.completedIds || {}).length > 0 ||
        Object.keys(log.missReasons || {}).length > 0 ||
        Object.keys(log.checklistChecked || {}).some((k) => log.checklistChecked[k]));

    const isToday = key === todayKey;

    if (log?.missReasons) {
      for (const reason of Object.values(log.missReasons)) {
        if (reason) reasonCounts[reason] = (reasonCounts[reason] || 0) + 1;
      }
    }

    const doneCount = Object.keys(log?.completedIds || {}).length;
    if (doneCount >= threshold) {
      runningStreak++;
      if (runningStreak > bestStreak) bestStreak = runningStreak;
    } else {
      runningStreak = 0;
    }

    if (hasData || isToday) {
      activeDaysTracked++;
      const summary = summarizeDay(key, todayKey, tasks, logs, nowMs);
      const dayEligible = isToday
        ? Math.max(0, summary.completedCount + summary.missedCount)
        : summary.totalTasks;
      const dayDone = summary.completedCount;

      done30 += dayDone;
      eligible30 += dayEligible;
      if (keys7Set.has(key)) {
        done7 += dayDone;
        eligible7 += dayEligible;
      }

      for (const ev of summary.evaluatedTasks) {
        if (ev.status === 'completed' || ev.status === 'missed') {
          const entry = slotMap.get(ev.task.id);
          if (entry) {
            entry.eligible++;
            if (ev.status === 'completed') entry.completed++;
          }
        }
      }
    }
  }

  const score7d = eligible7 > 0 ? Math.round((done7 / eligible7) * 100) : 0;
  const score30d = eligible30 > 0 ? Math.round((done30 / eligible30) * 100) : 0;
  const currentStreak = computeStreak(todayKey, tasks, logs);
  if (currentStreak > bestStreak) bestStreak = currentStreak;

  const slotStats: SlotStat[] = Array.from(slotMap.entries())
    .filter(([, v]) => v.eligible > 0)
    .map(([taskId, v]) => ({
      taskId,
      title: v.title,
      completed: v.completed,
      eligible: v.eligible,
      pct: Math.round((v.completed / v.eligible) * 100),
    }));

  const sortedByPct = [...slotStats].sort((a, b) => b.pct - a.pct || b.completed - a.completed);
  const strongestSlot = sortedByPct[0] ?? null;
  const weakestSlot = sortedByPct.length > 1 ? sortedByPct[sortedByPct.length - 1] : null;

  const missReasonBreakdown = Object.entries(reasonCounts)
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count);

  return {
    score7d,
    score30d,
    currentStreak,
    bestStreak,
    strongestSlot,
    weakestSlot,
    missReasonBreakdown,
    topMissReason: missReasonBreakdown[0] ?? null,
    activeDaysTracked,
  };
}

export function triggerHaptic(pattern: number | number[] = 14): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Haptics unsupported
  }
}
