import type { AppState, DayLog, MotionPreset, RoutineTask, ThemeMode } from '../types';
import { DEFAULT_TASKS } from './defaults';
import { addDaysToKey, formatDateKey } from './timeEngine';

export const STORAGE_KEY = 'cadence_pwa_v1';
const STATE_VERSION = 1;

export function createEmptyDayLog(): DayLog {
  return {
    completedIds: {},
    checklistChecked: {},
    workoutReps: {},
    missReasons: {},
  };
}

export function createInitialState(): AppState {
  return {
    version: STATE_VERSION,
    tasks: DEFAULT_TASKS.map((t) => ({ ...t })),
    logs: {},
    theme: 'dark',
    installPromptSeen: false,
    demoMode: false,
    demoMinutes: null,
    soundAlertsEnabled: true,
    motionPreset: 'balanced',
  };
}

/**
 * Deletes any day logs strictly older than 30 days relative to local today.
 */
export function pruneOldLogs(
  logs: Record<string, DayLog>,
  referenceDate: Date = new Date()
): Record<string, DayLog> {
  const cutoffKey = addDaysToKey(formatDateKey(referenceDate), -30);
  const pruned: Record<string, DayLog> = {};
  for (const [key, value] of Object.entries(logs)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(key) && key >= cutoffKey) {
      pruned[key] = value;
    }
  }
  return pruned;
}

function isValidTask(input: unknown): input is RoutineTask {
  if (!input || typeof input !== 'object') return false;
  const t = input as Partial<RoutineTask>;
  const timeRe = /^([01]\d|2[0-3]):([0-5]\d)$/;
  const validCategories = ['study', 'workout', 'skills', 'health', 'sleep'];
  return (
    typeof t.id === 'string' &&
    t.id.trim().length > 0 &&
    typeof t.title === 'string' &&
    t.title.trim().length > 0 &&
    typeof t.startTime === 'string' &&
    timeRe.test(t.startTime) &&
    typeof t.endTime === 'string' &&
    timeRe.test(t.endTime) &&
    typeof t.category === 'string' &&
    validCategories.includes(t.category)
  );
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const tasks = Array.isArray(parsed.tasks) && parsed.tasks.length > 0
      ? parsed.tasks.filter(isValidTask).map((t, idx) => ({
          ...t,
          subtitle: typeof t.subtitle === 'string' ? t.subtitle : '',
          order: typeof t.order === 'number' ? t.order : idx,
        }))
      : DEFAULT_TASKS.map((t) => ({ ...t }));

    const theme: ThemeMode = parsed.theme === 'light' ? 'light' : 'dark';
    const rawLogs = parsed.logs && typeof parsed.logs === 'object' ? parsed.logs : {};
    const logs = pruneOldLogs(rawLogs);

    return {
      version: STATE_VERSION,
      tasks: tasks.length > 0 ? tasks : DEFAULT_TASKS.map((t) => ({ ...t })),
      logs,
      theme,
      installPromptSeen: Boolean(parsed.installPromptSeen),
      demoMode: Boolean(parsed.demoMode),
      demoMinutes: typeof parsed.demoMinutes === 'number' ? parsed.demoMinutes : null,
      soundAlertsEnabled: parsed.soundAlertsEnabled !== false,
      motionPreset: (
        parsed.motionPreset === 'minimal' ||
        parsed.motionPreset === 'balanced' ||
        parsed.motionPreset === 'showcase'
          ? parsed.motionPreset
          : 'balanced'
      ) as MotionPreset,
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state: AppState): void {
  try {
    const payload: AppState = {
      ...state,
      logs: pruneOldLogs(state.logs),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Storage quota or private browsing mode
  }
}

export function applyThemeToDOM(theme: ThemeMode): void {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  const meta = document.getElementById('theme-color-meta');
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#000000' : '#ffffff');
  }
}

export function exportBackupJSON(state: AppState): string {
  return JSON.stringify(
    {
      app: 'Cadence',
      exportedAt: new Date().toISOString(),
      version: STATE_VERSION,
      data: {
        tasks: state.tasks,
        logs: pruneOldLogs(state.logs),
        theme: state.theme,
      },
    },
    null,
    2
  );
}

export function importBackupJSON(jsonText: string): { ok: true; state: Partial<AppState> } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText);
    const source = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;
    if (!source || typeof source !== 'object') {
      return { ok: false, error: 'Invalid backup file structure.' };
    }
    const tasks = Array.isArray(source.tasks) ? source.tasks.filter(isValidTask) : [];
    if (tasks.length === 0) {
      return { ok: false, error: 'No valid routine tasks found in backup.' };
    }
    const rawLogs = source.logs && typeof source.logs === 'object' ? source.logs : {};
    const theme: ThemeMode = source.theme === 'light' ? 'light' : 'dark';
    return {
      ok: true,
      state: {
        tasks: (tasks as RoutineTask[]).map((t: RoutineTask, idx: number) => ({
          ...t,
          subtitle: typeof t.subtitle === 'string' ? t.subtitle : '',
          order: typeof t.order === 'number' ? t.order : idx,
        })),
        logs: pruneOldLogs(rawLogs),
        theme,
      },
    };
  } catch {
    return { ok: false, error: 'Could not parse JSON file.' };
  }
}
