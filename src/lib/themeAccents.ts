import type { TaskCategory } from '../types';

export interface CategoryPalette {
  label: string;
  strokeHex: string;
  glowDark: string;
  glowLight: string;
  accentText: string;
  accentBgSoft: string;
  buttonBg: string;
  buttonText: string;
  ringGlow: string;
}

export const CATEGORY_PALETTES: Record<TaskCategory, CategoryPalette> = {
  study: {
    label: 'Study',
    strokeHex: '#6366f1',
    glowDark: 'radial-gradient(ellipse 80% 55% at 50% 10%, rgba(99, 102, 241, 0.24), rgba(6, 182, 212, 0.12) 45%, rgba(0, 0, 0, 0) 78%)',
    glowLight: 'radial-gradient(ellipse 80% 55% at 50% 10%, rgba(99, 102, 241, 0.14), rgba(6, 182, 212, 0.08) 45%, rgba(255, 255, 255, 0) 78%)',
    accentText: 'text-indigo-600 dark:text-cyan-400',
    accentBgSoft: 'bg-indigo-500/12 dark:bg-indigo-500/20',
    buttonBg: 'bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-500 dark:hover:bg-indigo-400',
    buttonText: 'text-white',
    ringGlow: 'drop-shadow(0 0 12px rgba(99, 102, 241, 0.45))',
  },
  workout: {
    label: 'Workout',
    strokeHex: '#f97316',
    glowDark: 'radial-gradient(ellipse 80% 55% at 50% 10%, rgba(249, 115, 22, 0.25), rgba(251, 113, 133, 0.12) 45%, rgba(0, 0, 0, 0) 78%)',
    glowLight: 'radial-gradient(ellipse 80% 55% at 50% 10%, rgba(249, 115, 22, 0.15), rgba(251, 113, 133, 0.08) 45%, rgba(255, 255, 255, 0) 78%)',
    accentText: 'text-orange-600 dark:text-orange-400',
    accentBgSoft: 'bg-orange-500/12 dark:bg-orange-500/20',
    buttonBg: 'bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-400 hover:to-rose-400',
    buttonText: 'text-white',
    ringGlow: 'drop-shadow(0 0 12px rgba(249, 115, 22, 0.45))',
  },
  skills: {
    label: 'Skills',
    strokeHex: '#10b981',
    glowDark: 'radial-gradient(ellipse 80% 55% at 50% 10%, rgba(16, 185, 129, 0.23), rgba(52, 211, 153, 0.08) 45%, rgba(0, 0, 0, 0) 78%)',
    glowLight: 'radial-gradient(ellipse 80% 55% at 50% 10%, rgba(16, 185, 129, 0.14), rgba(52, 211, 153, 0.06) 45%, rgba(255, 255, 255, 0) 78%)',
    accentText: 'text-emerald-600 dark:text-emerald-400',
    accentBgSoft: 'bg-emerald-500/12 dark:bg-emerald-500/20',
    buttonBg: 'bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-500 dark:hover:bg-emerald-400',
    buttonText: 'text-white dark:text-neutral-950',
    ringGlow: 'drop-shadow(0 0 12px rgba(16, 185, 129, 0.45))',
  },
  health: {
    label: 'Health',
    strokeHex: '#8b5cf6',
    glowDark: 'radial-gradient(ellipse 80% 55% at 50% 10%, rgba(139, 92, 246, 0.24), rgba(59, 130, 246, 0.11) 45%, rgba(0, 0, 0, 0) 78%)',
    glowLight: 'radial-gradient(ellipse 80% 55% at 50% 10%, rgba(139, 92, 246, 0.14), rgba(59, 130, 246, 0.07) 45%, rgba(255, 255, 255, 0) 78%)',
    accentText: 'text-violet-600 dark:text-violet-400',
    accentBgSoft: 'bg-violet-500/12 dark:bg-violet-500/20',
    buttonBg: 'bg-violet-600 dark:bg-violet-500 hover:bg-violet-500 dark:hover:bg-violet-400',
    buttonText: 'text-white',
    ringGlow: 'drop-shadow(0 0 12px rgba(139, 92, 246, 0.45))',
  },
  sleep: {
    label: 'Sleep',
    strokeHex: '#6366f1',
    glowDark: 'radial-gradient(ellipse 80% 55% at 50% 10%, rgba(99, 102, 241, 0.22), rgba(30, 58, 138, 0.18) 45%, rgba(0, 0, 0, 0) 78%)',
    glowLight: 'radial-gradient(ellipse 80% 55% at 50% 10%, rgba(99, 102, 241, 0.12), rgba(37, 99, 235, 0.07) 45%, rgba(255, 255, 255, 0) 78%)',
    accentText: 'text-blue-700 dark:text-indigo-300',
    accentBgSoft: 'bg-indigo-500/12 dark:bg-blue-500/20',
    buttonBg: 'bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-500 dark:hover:bg-indigo-400',
    buttonText: 'text-white',
    ringGlow: 'drop-shadow(0 0 12px rgba(99, 102, 241, 0.40))',
  },
};

export const URGENCY_GLOW_DARK =
  'radial-gradient(ellipse 85% 60% at 50% 10%, rgba(220, 38, 38, 0.30), rgba(245, 158, 11, 0.12) 48%, rgba(0, 0, 0, 0) 80%)';
export const URGENCY_GLOW_LIGHT =
  'radial-gradient(ellipse 85% 60% at 50% 10%, rgba(220, 38, 38, 0.16), rgba(245, 158, 11, 0.08) 48%, rgba(255, 255, 255, 0) 80%)';

export const BUFFER_GLOW_DARK =
  'radial-gradient(ellipse 75% 50% at 50% 10%, rgba(113, 113, 122, 0.14), rgba(0, 0, 0, 0) 75%)';
export const BUFFER_GLOW_LIGHT =
  'radial-gradient(ellipse 75% 50% at 50% 10%, rgba(113, 113, 122, 0.09), rgba(255, 255, 255, 0) 75%)';

/**
 * Returns a smooth Amber (#f59e0b) -> Crimson Red (#ef4444) interpolated hex color
 * as remainingMs shrinks from 10 minutes (600000ms) down to 0.
 */
export function getUrgencyColor(remainingMs: number): string {
  const tenMin = 10 * 60_000;
  const t = Math.max(0, Math.min(1, 1 - remainingMs / tenMin));
  const r = Math.round(245 + (239 - 245) * t);
  const g = Math.round(158 + (68 - 158) * t);
  const b = Math.round(11 + (68 - 11) * t);
  return `rgb(${r}, ${g}, ${b})`;
}
