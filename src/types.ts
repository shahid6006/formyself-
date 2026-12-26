export type TaskCategory = 'study' | 'workout' | 'skills' | 'health' | 'sleep';

export type TaskStatus = 'upcoming' | 'active' | 'completed' | 'missed';

export type ThemeMode = 'dark' | 'light';

export type ActiveTab = 'home' | 'tasks' | 'checklist' | 'record';

export type MotionPreset = 'minimal' | 'balanced' | 'showcase';

export interface RoutineTask {
  id: string;
  title: string;
  subtitle: string;
  category: TaskCategory;
  /** 24-hour local start time in HH:MM */
  startTime: string;
  /** 24-hour local end time in HH:MM; if <= startTime, spans past midnight */
  endTime: string;
  /** High-priority check-in window that overrides overlapping sleep display (e.g. Wake-Up Check-in) */
  isCheckInOverride?: boolean;
  /** Enable Push-up / Squat / Sit-up max cap counter when active */
  hasWorkoutCounter?: boolean;
  /** Target reps per exercise (default 100 max cap) */
  workoutCap?: number;
  order: number;
}

export interface ChecklistItem {
  id: string;
  label: string;
  detail: string;
  group: 'learning' | 'workout';
  linkedTaskId?: string;
}

export interface WorkoutReps {
  pushups: number;
  squats: number;
  situps: number;
}

export type MissReason = 'Overslept' | 'Emergency' | 'Distraction' | 'Tired';

export const MISS_REASONS: MissReason[] = ['Overslept', 'Emergency', 'Distraction', 'Tired'];

export interface DayLog {
  completedIds: Record<string, number>;
  checklistChecked: Record<string, boolean>;
  workoutReps: Record<string, WorkoutReps>;
  missReasons?: Record<string, MissReason>;
}

export interface AppState {
  version: number;
  tasks: RoutineTask[];
  logs: Record<string, DayLog>;
  theme: ThemeMode;
  installPromptSeen: boolean;
  demoMode: boolean;
  /** Minutes since midnight (0..1439) when demoMode is enabled */
  demoMinutes: number | null;
  soundAlertsEnabled: boolean;
  motionPreset: MotionPreset;
}

export interface EvaluatedTask {
  task: RoutineTask;
  status: TaskStatus;
  windowStartMs: number;
  windowEndMs: number;
  durationMinutes: number;
  completedAtMs: number | null;
  progress: number; // 0..1 elapsed inside active window
  remainingMs: number;
  opensInMs: number;
  spansMidnight: boolean;
  /** Date key the completion log belongs to (handles overnight sleep cleanly) */
  logDateKey: string;
}

export interface HeroResolution {
  activeTask: EvaluatedTask | null;
  nextTask: EvaluatedTask | null;
  /** Secondary ambient task (e.g., Sleep 22:00–06:00 while Wake-Up Check-in 05:00–06:00 takes focus) */
  backgroundTask: EvaluatedTask | null;
  /** Recently expired missed task if currently in a gap buffer */
  lastMissedTask: EvaluatedTask | null;
}
