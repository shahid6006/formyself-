import React, { useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  Clock,
  Download,
  ImageDown,
  Moon,
  Plus,
  RotateCcw,
  Smartphone,
  Sun,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import type { MotionPreset, ThemeMode } from '../types';
import { DEMO_PRESETS } from '../lib/defaults';
import { MOTION_PRESETS } from '../lib/motionDirector';
import { playPreOpenChime, unlockAudio } from '../lib/audioEngine';
import { formatMinutesToHHMM, parseHHMM, triggerHaptic } from '../lib/timeEngine';

interface SettingsModalProps {
  open: boolean;
  theme: ThemeMode;
  motionPreset: MotionPreset;
  demoMode: boolean;
  demoMinutes: number | null;
  soundAlertsEnabled: boolean;
  isInstalled: boolean;
  onClose: () => void;
  onToggleTheme: () => void;
  onChangeMotionPreset: (preset: MotionPreset) => void;
  onToggleSoundAlerts: () => void;
  onAddTask: () => void;
  onResetDefault: () => void;
  onExportJSON: () => void;
  onExportReportCard: () => void;
  onImportJSON: (file: File) => void;
  onOpenInstallPrompt: () => void;
  onToggleDemoMode: (enabled: boolean) => void;
  onSetDemoMinutes: (minutes: number | null) => void;
  statusMessage: string | null;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  theme,
  motionPreset,
  demoMode,
  demoMinutes,
  soundAlertsEnabled,
  isInstalled,
  onClose,
  onToggleTheme,
  onChangeMotionPreset,
  onToggleSoundAlerts,
  onAddTask,
  onResetDefault,
  onExportJSON,
  onExportReportCard,
  onImportJSON,
  onOpenInstallPrompt,
  onToggleDemoMode,
  onSetDemoMinutes,
  statusMessage,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const customTimeValue = demoMinutes !== null ? formatMinutesToHHMM(demoMinutes) : '07:30';

  return (
    <div
      className="animate-cadence-scrim fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Settings and routine management"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl sm:rounded-3xl cadence-glass bg-white/95 dark:bg-[#0b0c10]/90 p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto animate-cadence-sheet pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-neutral-300 dark:bg-neutral-700 sm:hidden" />

        <div className="flex items-center justify-between gap-2 mb-5">
          <h2 className="text-lg font-semibold tracking-tight text-neutral-950 dark:text-neutral-50">
            Settings &amp; Backup
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3.5">
          {/* Theme Toggle */}
          <div className="flex items-center justify-between gap-3 rounded-2xl cadence-glass-inset p-3.5">
            <div className="flex items-center gap-3">
              {theme === 'dark' ? (
                <Moon className="w-4 h-4 text-indigo-400" aria-hidden="true" />
              ) : (
                <Sun className="w-4 h-4 text-amber-600" aria-hidden="true" />
              )}
              <div>
                <div className="text-sm font-medium text-neutral-950 dark:text-neutral-50">
                  Appearance
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  {theme === 'dark' ? 'OLED Pure Black' : 'Light Crisp White'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(10);
                onToggleTheme();
              }}
              className="min-h-[38px] px-3.5 rounded-xl bg-neutral-950 dark:bg-white text-xs font-semibold text-white dark:text-neutral-950 cursor-pointer"
            >
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>

          {/* Motion Preset (Minimal / Balanced / Showcase) */}
          <div className="rounded-2xl cadence-glass-inset p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-medium text-neutral-950 dark:text-neutral-50">
                Motion Preset
              </div>
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {MOTION_PRESETS.find((m) => m.id === motionPreset)?.desc}
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="Select motion preset"
              className="relative grid grid-cols-3 rounded-xl bg-neutral-200/70 dark:bg-black/50 p-1"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-lg bg-white dark:bg-neutral-800 shadow-sm transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: 'calc((100% - 8px) / 3)',
                  transform: `translate3d(${MOTION_PRESETS.findIndex((m) => m.id === motionPreset) * 100}%, 0, 0)`,
                }}
              />
              {MOTION_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={motionPreset === preset.id}
                  onClick={() => {
                    triggerHaptic(8);
                    onChangeMotionPreset(preset.id);
                  }}
                  className={`relative z-10 min-h-[32px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    motionPreset === preset.id
                      ? 'text-neutral-950 dark:text-neutral-50'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Offline Audio Chimes Toggle */}
          <div className="flex items-center justify-between gap-3 rounded-2xl cadence-glass-inset p-3.5">
            <div className="flex items-center gap-3 min-w-0">
              {soundAlertsEnabled ? (
                <Bell className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
              ) : (
                <BellOff className="w-4 h-4 text-neutral-500 shrink-0" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <div className="text-sm font-medium text-neutral-950 dark:text-neutral-50">
                  Offline Audio Chimes
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Alert 5m before open &amp; 10m before close
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  playPreOpenChime();
                }}
                title="Test offline chime"
                aria-label="Test offline audio chime"
                className="flex h-[36px] w-[36px] items-center justify-center rounded-xl border border-neutral-300/70 dark:border-white/15 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-white/10 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  unlockAudio();
                  onToggleSoundAlerts();
                }}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                  soundAlertsEnabled
                    ? 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-neutral-950'
                    : 'bg-neutral-200 dark:bg-white/10 text-neutral-700 dark:text-neutral-300'
                }`}
              >
                {soundAlertsEnabled ? 'On' : 'Off'}
              </button>
            </div>
          </div>

          {/* Install App */}
          {!isInstalled && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenInstallPrompt();
              }}
              className="flex w-full min-h-[48px] items-center justify-between rounded-2xl bg-indigo-500/12 dark:bg-indigo-500/15 border border-indigo-500/30 px-4 py-3 text-left hover:bg-indigo-500/20 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Smartphone className="w-4 h-4 text-indigo-600 dark:text-cyan-400" aria-hidden="true" />
                <div>
                  <div className="text-sm font-semibold text-neutral-950 dark:text-neutral-50">
                    Install / Get Android App
                  </div>
                  <div className="text-xs text-neutral-600 dark:text-neutral-400">
                    Direct install · PWA ZIP bundle · APK guide
                  </div>
                </div>
              </div>
            </button>
          )}

          {/* Task Actions */}
          <div className="space-y-1.5 border-t border-neutral-200/80 dark:border-white/[0.08] pt-4">
            <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-2">
              Routine &amp; Reports
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onAddTask();
              }}
              className="flex w-full min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-medium text-neutral-900 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 text-neutral-500" aria-hidden="true" />
              Add New Routine Slot
            </button>

            <button
              type="button"
              onClick={onExportReportCard}
              className="flex w-full min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-medium text-neutral-900 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <ImageDown className="w-4 h-4 text-indigo-500 dark:text-cyan-400" aria-hidden="true" />
              Export Discipline Report (PNG)
            </button>

            <button
              type="button"
              onClick={onExportJSON}
              className="flex w-full min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-medium text-neutral-900 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-neutral-500" aria-hidden="true" />
              Export JSON Backup
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-medium text-neutral-900 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4 text-neutral-500" aria-hidden="true" />
              Import JSON Backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportJSON(file);
                e.target.value = '';
              }}
            />

            {confirmReset ? (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-red-500/10 border border-red-500/25 px-3 py-2.5">
                <span className="text-xs font-medium text-red-700 dark:text-red-300">
                  Reset schedule to default slots?
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetDefault();
                      setConfirmReset(false);
                    }}
                    className="min-h-[32px] px-2.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[32px] px-2 rounded-lg text-xs text-neutral-600 dark:text-neutral-400 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex w-full min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Reset to Default Routine
              </button>
            )}
          </div>

          {/* Demo Time Travel (Debug) — off by default */}
          <div className="border-t border-neutral-200/80 dark:border-white/[0.08] pt-4">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-neutral-500" aria-hidden="true" />
                <div>
                  <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                    Demo Time Travel (Debug)
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Test category glows, last-10m urgency &amp; missed stamps
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={demoMode}
                onChange={(e) => {
                  triggerHaptic(8);
                  onToggleDemoMode(e.target.checked);
                }}
                className="h-4 w-4 accent-indigo-500"
              />
            </label>

            {demoMode && (
              <div className="mt-3 space-y-2.5 rounded-2xl cadence-glass-inset p-3">
                <div className="flex flex-wrap gap-1.5">
                  {DEMO_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => onSetDemoMinutes(preset.minutes)}
                      className={`min-h-[32px] px-2.5 rounded-lg font-tabular text-xs font-medium cursor-pointer ${
                        demoMinutes === preset.minutes
                          ? 'bg-amber-500 text-neutral-950'
                          : 'bg-neutral-200/80 dark:bg-white/10 text-neutral-800 dark:text-neutral-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => onSetDemoMinutes(null)}
                    className={`min-h-[32px] px-2.5 rounded-lg text-xs font-medium cursor-pointer ${
                      demoMinutes === null
                        ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-950'
                        : 'bg-neutral-200/80 dark:bg-white/10 text-neutral-800 dark:text-neutral-200'
                    }`}
                  >
                    Real Time
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">
                    Custom time (try 08:55 for urgency!)
                  </span>
                  <input
                    type="time"
                    value={customTimeValue}
                    onChange={(e) => {
                      const parsed = parseHHMM(e.target.value);
                      onSetDemoMinutes(parsed.totalMinutes);
                    }}
                    className="min-h-[34px] rounded-lg border border-neutral-300 dark:border-white/15 bg-white dark:bg-black px-2 font-tabular text-xs text-neutral-950 dark:text-neutral-50"
                  />
                </div>
              </div>
            )}
          </div>

          {statusMessage && (
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 text-center">
              {statusMessage}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
