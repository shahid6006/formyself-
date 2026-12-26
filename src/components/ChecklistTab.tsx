import React, { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import type { MotionPreset } from '../types';
import { DAILY_CHECKLIST } from '../lib/defaults';
import { getStaggerStyle } from '../lib/motionDirector';
import { triggerHaptic } from '../lib/timeEngine';

interface ChecklistTabProps {
  todayChecked: Record<string, boolean>;
  motionPreset: MotionPreset;
  onToggleChecklist: (itemId: string) => void;
}

type ChecklistFilter = 'all' | 'learning' | 'workout';

const FILTER_OPTIONS: { id: ChecklistFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'learning', label: 'Learning' },
  { id: 'workout', label: 'Workout' },
];

export const ChecklistTab: React.FC<ChecklistTabProps> = ({
  todayChecked,
  motionPreset,
  onToggleChecklist,
}) => {
  const [filter, setFilter] = useState<ChecklistFilter>('all');

  const filteredItems = useMemo(() => {
    if (filter === 'all') return DAILY_CHECKLIST;
    return DAILY_CHECKLIST.filter((item) => item.group === filter);
  }, [filter]);

  const checkedCount = filteredItems.filter((item) => todayChecked[item.id]).length;
  const pct = filteredItems.length > 0 ? Math.round((checkedCount / filteredItems.length) * 100) : 0;
  const filterIdx = FILTER_OPTIONS.findIndex((f) => f.id === filter);

  return (
    <div className="mx-auto max-w-2xl space-y-5 motion-push-right">
      {/* Header + Progress Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-neutral-950 dark:text-neutral-50">
            Daily Checklists
          </h2>
          <p className="mt-0.5 font-tabular text-xs text-neutral-500 dark:text-neutral-400">
            {checkedCount} / {filteredItems.length} completed today · {pct}%
          </p>
        </div>

        {/* Segmented Filter Control with Smooth Gliding Active Indicator */}
        <div
          role="tablist"
          aria-label="Filter checklist group"
          className="relative grid grid-cols-3 rounded-xl bg-neutral-100 dark:bg-white/[0.06] p-1 min-w-[240px]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-lg bg-white dark:bg-neutral-800 shadow-sm transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              width: 'calc((100% - 8px) / 3)',
              transform: `translate3d(${filterIdx * 100}%, 0, 0)`,
            }}
          />
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={filter === opt.id}
              onClick={() => {
                triggerHaptic(8);
                setFilter(opt.id);
              }}
              className={`relative z-10 min-h-[32px] rounded-lg px-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filter === opt.id
                  ? 'text-neutral-950 dark:text-neutral-50'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-neutral-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Hairline progress track */}
      <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Staggered Checklist Rows */}
      <div
        key={filter}
        className="rounded-2xl cadence-glass divide-y divide-neutral-200/80 dark:divide-white/[0.06] overflow-hidden"
      >
        {filteredItems.map((item, idx) => {
          const checked = Boolean(todayChecked[item.id]);
          return (
            <button
              key={item.id}
              type="button"
              style={getStaggerStyle(idx, motionPreset)}
              onClick={() => {
                triggerHaptic(checked ? 8 : 14);
                onToggleChecklist(item.id);
              }}
              className="motion-stagger-item flex w-full items-center gap-3.5 px-4 py-3.5 text-left hover:bg-neutral-100/70 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all ${
                  checked
                    ? 'bg-emerald-600 dark:bg-emerald-500 border-emerald-600 dark:border-emerald-500 text-white dark:text-black'
                    : 'border-neutral-300 dark:border-white/20'
                }`}
              >
                {checked && (
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <div
                  className={`text-sm font-medium ${
                    checked
                      ? 'text-neutral-400 dark:text-neutral-500 line-through'
                      : 'text-neutral-900 dark:text-neutral-100'
                  }`}
                >
                  {item.label}
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                  {item.detail}
                </div>
              </div>

              <span className="text-[11px] font-medium text-neutral-400 dark:text-neutral-500 shrink-0">
                {item.group === 'learning' ? 'Skills' : 'Core'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
