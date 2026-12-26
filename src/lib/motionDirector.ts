import type { CSSProperties } from 'react';
import type { MotionPreset } from '../types';

export const MOTION_PRESETS: { id: MotionPreset; label: string; desc: string }[] = [
  { id: 'minimal', label: 'Minimal', desc: 'Instant, crisp transitions' },
  { id: 'balanced', label: 'Balanced', desc: 'Smooth native spring feel' },
  { id: 'showcase', label: 'Showcase', desc: 'Expressive slide & tilt depth' },
];

export function applyMotionPresetToDOM(preset: MotionPreset): void {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-motion', preset);
  }
}

/**
 * Computes a capped staggered entrance delay (25–35ms step, capped at 280ms)
 * for list rows in Checklist, Tasks, and Record tabs.
 */
export function getStaggerStyle(index: number, preset: MotionPreset): CSSProperties {
  if (preset === 'minimal') {
    return { animationDelay: '0ms' };
  }
  const step = preset === 'showcase' ? 34 : 26;
  const maxDelay = preset === 'showcase' ? 300 : 220;
  return {
    animationDelay: `${Math.min(index * step, maxDelay)}ms`,
  };
}

/**
 * Returns the directional push animation class for tab-to-tab or task-to-task slides.
 */
export function getDirectionalSlideClass(direction: 'left' | 'right'): string {
  return direction === 'right' ? 'motion-push-right' : 'motion-push-left';
}
