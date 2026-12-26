import React from 'react';
import { Flame, Moon, SlidersHorizontal, Sun, WifiOff } from 'lucide-react';
import type { ThemeMode } from '../types';
import { formatClockFull, formatDateReadable } from '../lib/timeEngine';
import { DevilEmblem } from './DevilEmblem';

interface TopBarProps {
  nowMs: number;
  streak: number;
  theme: ThemeMode;
  isOnline: boolean;
  demoMode: boolean;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  nowMs,
  streak,
  theme,
  isOnline,
  demoMode,
  onToggleTheme,
  onOpenSettings,
}) => {
  return (
    <header className="sticky top-0 z-30 w-full bg-white/90 dark:bg-black/90 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-900 pt-safe">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6">
        {/* Left: Devil Emblem + Live Clock + Date + Offline state */}
        <div className="flex min-w-0 items-center gap-2">
          <DevilEmblem className="w-7 h-7 shrink-0" />
          <span className="font-tabular text-lg font-semibold tracking-tight text-neutral-950 dark:text-neutral-50 whitespace-nowrap shrink-0">
            {formatClockFull(nowMs)}
          </span>
          <div className="hidden sm:flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 truncate">
            <span className="whitespace-nowrap">{formatDateReadable(nowMs)}</span>
            {!isOnline && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 whitespace-nowrap">
                  <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                  Offline
                </span>
              </>
            )}
            {demoMode && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-600 dark:text-amber-400 font-medium whitespace-nowrap">
                  Demo Clock
                </span>
              </>
            )}
          </div>
          {/* Compact mobile date / offline line */}
          <div className="flex sm:hidden items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400 min-w-0">
            {!isOnline ? (
              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 whitespace-nowrap">
                <WifiOff className="w-3 h-3" aria-hidden="true" />
                Offline
              </span>
            ) : demoMode ? (
              <span className="text-amber-600 dark:text-amber-400 font-medium whitespace-nowrap">
                Demo
              </span>
            ) : (
              <span className="truncate">{formatDateReadable(nowMs)}</span>
            )}
          </div>
        </div>

        {/* Right: Streak + Theme Switch + Manage Tasks / Settings */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <div
            className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-neutral-700 dark:text-neutral-300 font-tabular whitespace-nowrap shrink-0"
            title={`${streak}-day completion streak`}
            aria-label={`${streak} day streak`}
          >
            <Flame
              className={`w-4 h-4 ${
                streak > 0
                  ? 'text-amber-500 fill-amber-500/20'
                  : 'text-neutral-400 dark:text-neutral-600'
              }`}
              aria-hidden="true"
            />
            <span>{streak}d</span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light mode' : 'Dark OLED mode'}
            className="relative flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 active:scale-95 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500"
          >
            <span className="sr-only">Toggle theme</span>
            {theme === 'dark' ? (
              <Sun className="w-[18px] h-[18px] text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="w-[18px] h-[18px] text-neutral-800" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Manage tasks and settings"
            title="Manage tasks & settings"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 active:scale-95 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500"
          >
            <SlidersHorizontal className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
};
