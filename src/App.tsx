import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarCheck2, CheckSquare, Clock, ListChecks } from 'lucide-react';
import type {
  ActiveTab,
  AppState,
  MissReason,
  MotionPreset,
  RoutineTask,
  WorkoutReps,
} from './types';
import { DEFAULT_TASKS } from './lib/defaults';
import { applyMotionPresetToDOM } from './lib/motionDirector';
import {
  applyThemeToDOM,
  createEmptyDayLog,
  exportBackupJSON,
  importBackupJSON,
  loadState,
  pruneOldLogs,
  saveState,
} from './lib/storage';
import {
  computeAnalytics,
  computeStreak,
  evaluateScheduleForNow,
  formatDateKey,
  getEffectiveNowMs,
  resolveHero,
  summarizeDay,
} from './lib/timeEngine';
import {
  BUFFER_GLOW_DARK,
  BUFFER_GLOW_LIGHT,
  CATEGORY_PALETTES,
  URGENCY_GLOW_DARK,
  URGENCY_GLOW_LIGHT,
} from './lib/themeAccents';
import { playPreOpenChime, playUrgencyChime } from './lib/audioEngine';
import { downloadDisciplineReportPNG } from './lib/reportCard';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import { SplashScreen } from './components/SplashScreen';
import { TopBar } from './components/TopBar';
import { HeroFocusStage } from './components/HeroFocusStage';
import { TasksTimelineTab } from './components/TasksTimelineTab';
import { ChecklistTab } from './components/ChecklistTab';
import { RecordTab } from './components/RecordTab';
import { TaskEditorModal } from './components/TaskEditorModal';
import { SettingsModal } from './components/SettingsModal';
import { InstallPromptModal } from './components/InstallPromptModal';

const EMPTY_REPS: WorkoutReps = { pushups: 0, squats: 0, situps: 0 };

const TABS: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Clock },
  { id: 'tasks', label: 'Tasks', icon: ListChecks },
  { id: 'checklist', label: 'Checklist', icon: CheckSquare },
  { id: 'record', label: 'Record', icon: CalendarCheck2 },
];

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [realNowMs, setRealNowMs] = useState<number>(() => Date.now());
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [showSplash, setShowSplash] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<RoutineTask | null>(null);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [focusLock, setFocusLock] = useState(false);

  const wakeLockSupported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const [wakeLockDesired, setWakeLockDesired] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);
  const firedChimesRef = useRef<Set<string>>(new Set());

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const statusTimerRef = useRef<number | null>(null);

  const flashStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    if (statusTimerRef.current) window.clearTimeout(statusTimerRef.current);
    statusTimerRef.current = window.setTimeout(() => setStatusMessage(null), 3200);
  }, []);

  useEffect(() => {
    applyThemeToDOM(state.theme);
    applyMotionPresetToDOM(state.motionPreset);
    saveState(state);
  }, [state]);

  // Screen Wake Lock API lifecycle
  useEffect(() => {
    if (!wakeLockSupported) return;
    let cancelled = false;

    const acquire = async () => {
      if (!wakeLockDesired || document.visibilityState !== 'visible') return;
      try {
        const nav = navigator as unknown as {
          wakeLock: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
        };
        const sentinel = await nav.wakeLock.request('screen');
        if (cancelled) {
          sentinel.release().catch(() => undefined);
          return;
        }
        wakeLockRef.current = sentinel;
        setWakeLockActive(true);
      } catch {
        setWakeLockActive(false);
      }
    };

    const release = async () => {
      try {
        await wakeLockRef.current?.release();
      } catch {
        // ignore
      }
      wakeLockRef.current = null;
      setWakeLockActive(false);
    };

    if (wakeLockDesired) acquire();
    else release();

    const onVisibility = () => {
      if (wakeLockDesired && document.visibilityState === 'visible') acquire();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      release();
    };
  }, [wakeLockDesired, wakeLockSupported]);

  // Real system clock tick via Date.now()
  useEffect(() => {
    const tick = () => setRealNowMs(Date.now());
    const id = window.setInterval(tick, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        tick();
        setState((prev) => ({ ...prev, logs: pruneOldLogs(prev.logs) }));
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Show custom "Install App on Phone" modal once on very first open
  useEffect(() => {
    if (showSplash || isInstalled || state.installPromptSeen) return;
    const timer = window.setTimeout(() => setInstallModalOpen(true), 400);
    return () => window.clearTimeout(timer);
  }, [showSplash, isInstalled, state.installPromptSeen]);

  const effectiveNowMs = useMemo(
    () => getEffectiveNowMs(realNowMs, state.demoMode, state.demoMinutes),
    [realNowMs, state.demoMode, state.demoMinutes]
  );

  const todayKey = useMemo(() => formatDateKey(new Date(effectiveNowMs)), [effectiveNowMs]);

  const evaluated = useMemo(
    () => evaluateScheduleForNow(state.tasks, effectiveNowMs, state.logs),
    [state.tasks, effectiveNowMs, state.logs]
  );

  const heroResolution = useMemo(
    () => resolveHero(evaluated, effectiveNowMs),
    [evaluated, effectiveNowMs]
  );

  // Offline Web Audio chimes (5m before open / 10m before close)
  useEffect(() => {
    if (!state.soundAlertsEnabled || state.demoMode) return;
    const { activeTask, nextTask } = heroResolution;

    if (activeTask && activeTask.status === 'active') {
      const key = `close10-${activeTask.logDateKey}-${activeTask.task.id}`;
      if (
        activeTask.remainingMs > 0 &&
        activeTask.remainingMs <= 10 * 60_000 &&
        activeTask.remainingMs > 9 * 60_000 + 30_000 &&
        !firedChimesRef.current.has(key)
      ) {
        firedChimesRef.current.add(key);
        playUrgencyChime();
      }
    }

    if (nextTask) {
      const key = `open5-${todayKey}-${nextTask.task.id}`;
      if (
        nextTask.opensInMs > 0 &&
        nextTask.opensInMs <= 5 * 60_000 &&
        nextTask.opensInMs > 4 * 60_000 + 30_000 &&
        !firedChimesRef.current.has(key)
      ) {
        firedChimesRef.current.add(key);
        playPreOpenChime();
      }
    }
  }, [heroResolution, state.soundAlertsEnabled, state.demoMode, todayKey]);

  const streak = useMemo(
    () => computeStreak(todayKey, state.tasks, state.logs),
    [todayKey, state.tasks, state.logs]
  );

  const activeWorkoutReps = useMemo<WorkoutReps>(() => {
    const active = heroResolution.activeTask;
    if (!active) return EMPTY_REPS;
    return state.logs[active.logDateKey]?.workoutReps?.[active.task.id] ?? EMPTY_REPS;
  }, [heroResolution.activeTask, state.logs]);

  const missReasonsToday = useMemo(
    () => state.logs[todayKey]?.missReasons ?? {},
    [state.logs, todayKey]
  );

  const todayChecked = useMemo(
    () => state.logs[todayKey]?.checklistChecked ?? {},
    [state.logs, todayKey]
  );

  // Adaptive Ambient Glow cross-fade layer
  const ambientGlowBg = useMemo(() => {
    const isDark = state.theme === 'dark';
    const active = heroResolution.activeTask;
    if (!active) return isDark ? BUFFER_GLOW_DARK : BUFFER_GLOW_LIGHT;
    const isUrgent =
      active.status !== 'completed' &&
      active.remainingMs > 0 &&
      active.remainingMs <= 10 * 60_000;
    if (isUrgent) return isDark ? URGENCY_GLOW_DARK : URGENCY_GLOW_LIGHT;
    const palette = CATEGORY_PALETTES[active.task.category];
    return isDark ? palette.glowDark : palette.glowLight;
  }, [heroResolution.activeTask, state.theme]);

  const handleToggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const handleChangeMotionPreset = useCallback((preset: MotionPreset) => {
    setState((prev) => ({ ...prev, motionPreset: preset }));
  }, []);

  const handleToggleComplete = useCallback((taskId: string, logDateKey: string) => {
    setState((prev) => {
      const now = getEffectiveNowMs(Date.now(), prev.demoMode, prev.demoMinutes);
      const evalList = evaluateScheduleForNow(prev.tasks, now, prev.logs);
      const target = evalList.find((e) => e.task.id === taskId);
      if (!target || now < target.windowStartMs || now >= target.windowEndMs) {
        return prev;
      }

      const existingLog = prev.logs[logDateKey] ?? createEmptyDayLog();
      const completedIds = { ...existingLog.completedIds };
      if (completedIds[taskId]) delete completedIds[taskId];
      else completedIds[taskId] = now;

      return {
        ...prev,
        logs: {
          ...prev.logs,
          [logDateKey]: { ...existingLog, completedIds },
        },
      };
    });
  }, []);

  const handleSetMissReason = useCallback(
    (taskId: string, logDateKey: string, reason: MissReason | null) => {
      setState((prev) => {
        const existingLog = prev.logs[logDateKey] ?? createEmptyDayLog();
        const missReasons = { ...(existingLog.missReasons ?? {}) };
        if (reason === null) delete missReasons[taskId];
        else missReasons[taskId] = reason;
        return {
          ...prev,
          logs: {
            ...prev.logs,
            [logDateKey]: { ...existingLog, missReasons },
          },
        };
      });
    },
    []
  );

  const handleUpdateWorkoutRep = useCallback(
    (taskId: string, field: keyof WorkoutReps, delta: number, cap: number) => {
      const logKey = heroResolution.activeTask?.logDateKey ?? todayKey;
      setState((prev) => {
        const existingLog = prev.logs[logKey] ?? createEmptyDayLog();
        const prevReps = existingLog.workoutReps[taskId] ?? { ...EMPTY_REPS };
        const nextVal = Math.max(0, Math.min(cap, prevReps[field] + delta));
        return {
          ...prev,
          logs: {
            ...prev.logs,
            [logKey]: {
              ...existingLog,
              workoutReps: {
                ...existingLog.workoutReps,
                [taskId]: { ...prevReps, [field]: nextVal },
              },
            },
          },
        };
      });
    },
    [heroResolution.activeTask, todayKey]
  );

  const handleToggleChecklist = useCallback(
    (itemId: string) => {
      setState((prev) => {
        const existingLog = prev.logs[todayKey] ?? createEmptyDayLog();
        return {
          ...prev,
          logs: {
            ...prev.logs,
            [todayKey]: {
              ...existingLog,
              checklistChecked: {
                ...existingLog.checklistChecked,
                [itemId]: !existingLog.checklistChecked[itemId],
              },
            },
          },
        };
      });
    },
    [todayKey]
  );

  const handleSaveTask = useCallback((taskInput: Omit<RoutineTask, 'order'>) => {
    setState((prev) => {
      const exists = prev.tasks.some((t) => t.id === taskInput.id);
      if (exists) {
        return {
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === taskInput.id ? { ...t, ...taskInput } : t
          ),
        };
      }
      const nextOrder = prev.tasks.reduce((max, t) => Math.max(max, t.order), -1) + 1;
      return {
        ...prev,
        tasks: [...prev.tasks, { ...taskInput, order: nextOrder }],
      };
    });
  }, []);

  const handleMoveTask = useCallback((taskId: string, direction: 'up' | 'down') => {
    setState((prev) => {
      const sorted = [...prev.tasks].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((t) => t.id === taskId);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx === -1 || swapIdx < 0 || swapIdx >= sorted.length) return prev;
      const next = [...sorted];
      [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
      return {
        ...prev,
        tasks: next.map((t, i) => ({ ...t, order: i })),
      };
    });
  }, []);

  const handleDeleteTask = useCallback((taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks
        .filter((t) => t.id !== taskId)
        .sort((a, b) => a.order - b.order)
        .map((t, i) => ({ ...t, order: i })),
    }));
  }, []);

  const handleResetDefault = useCallback(() => {
    setState((prev) => ({
      ...prev,
      tasks: DEFAULT_TASKS.map((t) => ({ ...t })),
    }));
    flashStatus('Schedule reset to default 24-hour routine.');
  }, [flashStatus]);

  const handleExportJSON = useCallback(() => {
    const json = exportBackupJSON(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cadence-backup-${todayKey}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    flashStatus('Backup JSON downloaded.');
  }, [state, todayKey, flashStatus]);

  const handleExportReportCard = useCallback(() => {
    const summary = summarizeDay(todayKey, todayKey, state.tasks, state.logs, effectiveNowMs);
    const analytics = computeAnalytics(todayKey, state.tasks, state.logs, effectiveNowMs);
    const ok = downloadDisciplineReportPNG({
      todayKey,
      todayCompleted: summary.completedCount,
      todayTotal: summary.totalTasks,
      todayPercent: summary.percentage,
      analytics,
    });
    flashStatus(ok ? 'Discipline Report PNG downloaded.' : 'Could not export image.');
  }, [todayKey, state.tasks, state.logs, effectiveNowMs, flashStatus]);

  const handleImportJSON = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = importBackupJSON(String(reader.result ?? ''));
        if (res.ok) {
          setState((prev) => ({
            ...prev,
            tasks: res.state.tasks ?? prev.tasks,
            logs: res.state.logs ?? prev.logs,
            theme: res.state.theme ?? prev.theme,
          }));
          flashStatus('Backup restored successfully.');
        } else {
          flashStatus(res.error);
        }
      };
      reader.readAsText(file);
    },
    [flashStatus]
  );

  const handleDismissInstall = useCallback(() => {
    setInstallModalOpen(false);
    setState((prev) => ({ ...prev, installPromptSeen: true }));
  }, []);

  const activeTabIndex = TABS.findIndex((t) => t.id === activeTab);

  return (
    <div className="relative min-h-screen bg-white dark:bg-black text-neutral-950 dark:text-neutral-100 transition-colors duration-300 overflow-x-hidden">
      {/* Adaptive Ambient Category / Urgency Glow Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-all duration-700 ease-out"
        style={{ background: ambientGlowBg }}
      />

      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}

      <div className="relative z-10 flex min-h-screen flex-col">
        {!focusLock && (
          <TopBar
            nowMs={effectiveNowMs}
            streak={streak}
            theme={state.theme}
            isOnline={isOnline}
            demoMode={state.demoMode}
            onToggleTheme={handleToggleTheme}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {/* Desktop Smooth Gliding 4-Tab Bar (strictly isolates HOME vs TASKS vs CHECKLIST vs RECORD) */}
        {!focusLock && (
          <div className="hidden sm:flex justify-center px-4 pt-5">
            <nav
              aria-label="Primary sections"
              className="relative grid grid-cols-4 rounded-2xl cadence-glass p-1 w-full max-w-md"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-xl bg-neutral-950 dark:bg-white/14 shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: 'calc((100% - 8px) / 4)',
                  transform: `translate3d(${activeTabIndex * 100}%, 0, 0)`,
                }}
              />
              {TABS.map(({ id, label, icon: Icon }) => {
                const selected = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    aria-current={selected ? 'page' : undefined}
                    className={`relative z-10 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'text-white dark:text-neutral-50'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-neutral-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    {label}
                  </button>
                );
              })}
            </nav>
          </div>
        )}

        {/* Main Viewport */}
        <main
          className={`flex-1 mx-auto w-full px-4 sm:px-6 ${
            focusLock
              ? 'max-w-lg py-5 flex items-center'
              : activeTab === 'home'
              ? 'max-w-lg py-6 pb-24 sm:pb-12 flex items-center'
              : 'max-w-4xl py-6 pb-24 sm:pb-12'
          }`}
        >
          {focusLock || activeTab === 'home' ? (
            /* STRICT HOME SCREEN ISOLATION: ONLY the currently active time-window task */
            <HeroFocusStage
              resolution={heroResolution}
              nowMs={effectiveNowMs}
              workoutReps={activeWorkoutReps}
              soundEnabled={state.soundAlertsEnabled}
              wakeLockActive={wakeLockActive}
              wakeLockSupported={wakeLockSupported}
              focusLock={focusLock}
              onToggleWakeLock={() => setWakeLockDesired((v) => !v)}
              onToggleFocusLock={() => setFocusLock((v) => !v)}
              onToggleComplete={handleToggleComplete}
              onUpdateWorkoutRep={handleUpdateWorkoutRep}
              onJumpToTasks={() => setActiveTab('tasks')}
            />
          ) : activeTab === 'tasks' ? (
            <TasksTimelineTab
              evaluated={evaluated}
              missReasonsToday={missReasonsToday}
              motionPreset={state.motionPreset}
              soundEnabled={state.soundAlertsEnabled}
              demoMode={state.demoMode}
              demoMinutes={state.demoMinutes}
              onSetDemoMinutes={(minutes) =>
                setState((prev) => ({ ...prev, demoMinutes: minutes }))
              }
              onDisableDemo={() =>
                setState((prev) => ({ ...prev, demoMode: false, demoMinutes: null }))
              }
              onToggleComplete={handleToggleComplete}
              onSetMissReason={handleSetMissReason}
              onAddTask={() => {
                setEditingTask(null);
                setEditorOpen(true);
              }}
              onEditTask={(task) => {
                setEditingTask(task);
                setEditorOpen(true);
              }}
              onMoveTask={handleMoveTask}
              onDeleteTask={handleDeleteTask}
            />
          ) : activeTab === 'checklist' ? (
            <ChecklistTab
              todayChecked={todayChecked}
              motionPreset={state.motionPreset}
              onToggleChecklist={handleToggleChecklist}
            />
          ) : (
            <RecordTab
              todayKey={todayKey}
              nowMs={effectiveNowMs}
              tasks={state.tasks}
              logs={state.logs}
              motionPreset={state.motionPreset}
              onExportReportCard={handleExportReportCard}
            />
          )}
        </main>

        {/* Mobile Fixed Bottom 4-Tab Bar with Smooth Gliding Top Indicator */}
        {!focusLock && (
          <nav
            aria-label="Primary mobile navigation"
            className="fixed bottom-0 left-0 right-0 z-30 sm:hidden bg-white/90 dark:bg-black/90 backdrop-blur-xl border-t border-neutral-200 dark:border-white/[0.08] pb-safe"
          >
            <div className="relative mx-auto grid h-16 max-w-lg grid-cols-4">
              {/* Gliding top active bar */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 h-[2.5px] bg-indigo-500 dark:bg-cyan-400 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: '25%',
                  transform: `translate3d(${activeTabIndex * 100}%, 0, 0)`,
                }}
              />
              {TABS.map(({ id, label, icon: Icon }) => {
                const selected = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    aria-current={selected ? 'page' : undefined}
                    className={`flex flex-col items-center justify-center gap-1 transition-all duration-200 active:scale-95 cursor-pointer ${
                      selected
                        ? 'text-indigo-600 dark:text-cyan-400'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                    <span className="text-[10px] font-semibold tracking-tight">{label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </div>

      {/* Modals */}
      <TaskEditorModal
        open={editorOpen}
        editingTask={editingTask}
        onClose={() => setEditorOpen(false)}
        onSave={handleSaveTask}
      />

      <SettingsModal
        open={settingsOpen}
        theme={state.theme}
        motionPreset={state.motionPreset}
        demoMode={state.demoMode}
        demoMinutes={state.demoMinutes}
        soundAlertsEnabled={state.soundAlertsEnabled}
        isInstalled={isInstalled}
        onClose={() => setSettingsOpen(false)}
        onToggleTheme={handleToggleTheme}
        onChangeMotionPreset={handleChangeMotionPreset}
        onToggleSoundAlerts={() =>
          setState((prev) => ({ ...prev, soundAlertsEnabled: !prev.soundAlertsEnabled }))
        }
        onAddTask={() => {
          setEditingTask(null);
          setEditorOpen(true);
        }}
        onResetDefault={handleResetDefault}
        onExportJSON={handleExportJSON}
        onExportReportCard={handleExportReportCard}
        onImportJSON={handleImportJSON}
        onOpenInstallPrompt={() => setInstallModalOpen(true)}
        onToggleDemoMode={(enabled) =>
          setState((prev) => ({
            ...prev,
            demoMode: enabled,
            demoMinutes: enabled ? prev.demoMinutes ?? 5 * 60 + 30 : null,
          }))
        }
        onSetDemoMinutes={(minutes) =>
          setState((prev) => ({ ...prev, demoMinutes: minutes }))
        }
        statusMessage={statusMessage}
      />

      <InstallPromptModal
        open={installModalOpen}
        isInstallable={isInstallable}
        isIOS={isIOS}
        isAndroid={isAndroid}
        onInstall={install}
        onDismiss={handleDismissInstall}
      />
    </div>
  );
}
