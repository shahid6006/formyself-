import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { RoutineTask, TaskCategory } from '../types';
import { CATEGORY_LABELS } from '../lib/defaults';
import { formatDuration, getDurationMinutes } from '../lib/timeEngine';

interface TaskEditorModalProps {
  open: boolean;
  editingTask: RoutineTask | null;
  onClose: () => void;
  onSave: (task: Omit<RoutineTask, 'order'>) => void;
}

const CATEGORIES: TaskCategory[] = ['study', 'workout', 'skills', 'health', 'sleep'];

export const TaskEditorModal: React.FC<TaskEditorModalProps> = ({
  open,
  editingTask,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('study');
  const [startTime, setStartTime] = useState('07:00');
  const [endTime, setEndTime] = useState('08:00');
  const [hasWorkoutCounter, setHasWorkoutCounter] = useState(false);
  const [workoutCap, setWorkoutCap] = useState(100);
  const [isCheckInOverride, setIsCheckInOverride] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setSubtitle(editingTask.subtitle);
      setCategory(editingTask.category);
      setStartTime(editingTask.startTime);
      setEndTime(editingTask.endTime);
      setHasWorkoutCounter(Boolean(editingTask.hasWorkoutCounter));
      setWorkoutCap(editingTask.workoutCap ?? 100);
      setIsCheckInOverride(Boolean(editingTask.isCheckInOverride));
    } else {
      setTitle('');
      setSubtitle('');
      setCategory('study');
      setStartTime('20:00');
      setEndTime('21:00');
      setHasWorkoutCounter(false);
      setWorkoutCap(100);
      setIsCheckInOverride(false);
    }
    setError('');
  }, [open, editingTask]);

  if (!open) return null;

  const durationMins = getDurationMinutes(startTime, endTime);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Please enter a task name.');
      return;
    }
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(startTime) || !/^([01]\d|2[0-3]):([0-5]\d)$/.test(endTime)) {
      setError('Use valid 24-hour times (HH:MM).');
      return;
    }

    onSave({
      id: editingTask ? editingTask.id : `custom-${Date.now()}`,
      title: trimmed,
      subtitle: subtitle.trim(),
      category,
      startTime,
      endTime,
      hasWorkoutCounter,
      workoutCap: Math.max(10, Math.min(500, Number(workoutCap) || 100)),
      isCheckInOverride,
    });
    onClose();
  };

  return (
    <div
      className="animate-cadence-scrim fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingTask ? 'Edit routine task' : 'Add routine task'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#0c0d10] border border-neutral-200 dark:border-neutral-800 p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto animate-cadence-sheet pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-neutral-300 dark:bg-neutral-700 sm:hidden" />

        <div className="flex items-center justify-between gap-2 mb-5">
          <h2 className="text-lg font-semibold tracking-tight text-neutral-950 dark:text-neutral-50">
            {editingTask ? 'Edit Routine Slot' : 'Add Routine Slot'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task editor"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Task Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Evening Walk or Study Block 5"
              maxLength={48}
              className="w-full min-h-[44px] rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#14161b] px-3.5 text-sm text-neutral-950 dark:text-neutral-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Description / Target
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Optional details for this strict window"
              maxLength={90}
              className="w-full min-h-[44px] rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#14161b] px-3.5 text-sm text-neutral-950 dark:text-neutral-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Category
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    if (cat === 'workout') setHasWorkoutCounter(true);
                  }}
                  className={`min-h-[38px] rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    category === cat
                      ? 'bg-neutral-950 dark:bg-amber-500 text-white dark:text-neutral-950'
                      : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-800'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Start Time (24h)
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#14161b] px-3 font-tabular text-sm text-neutral-950 dark:text-neutral-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                End Time (24h)
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#14161b] px-3 font-tabular text-sm text-neutral-950 dark:text-neutral-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <p className="text-xs font-tabular text-neutral-500 dark:text-neutral-400">
            Window duration: {formatDuration(durationMins)}
            {endTime <= startTime ? ' (spans past midnight)' : ''}
          </p>

          <div className="space-y-2.5 border-t border-neutral-200 dark:border-neutral-800 pt-3">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200">
                Show Workout Rep Counter (Push/Squat/Core)
              </span>
              <input
                type="checkbox"
                checked={hasWorkoutCounter}
                onChange={(e) => setHasWorkoutCounter(e.target.checked)}
                className="h-4 w-4 accent-amber-500"
              />
            </label>

            {hasWorkoutCounter && (
              <div className="flex items-center justify-between gap-3">
                <label className="text-xs text-neutral-600 dark:text-neutral-400">
                  Max Rep Cap per exercise
                </label>
                <input
                  type="number"
                  min={10}
                  max={500}
                  value={workoutCap}
                  onChange={(e) => setWorkoutCap(Number(e.target.value))}
                  className="w-24 min-h-[36px] rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#14161b] px-2.5 font-tabular text-xs text-neutral-950 dark:text-neutral-50"
                />
              </div>
            )}

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200">
                Priority Check-in (overrides overlapping sleep)
              </span>
              <input
                type="checkbox"
                checked={isCheckInOverride}
                onChange={(e) => setIsCheckInOverride(e.target.checked)}
                className="h-4 w-4 accent-amber-500"
              />
            </label>
          </div>

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>
          )}

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[46px] rounded-xl border border-neutral-300 dark:border-neutral-700 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[46px] rounded-xl bg-amber-500 text-sm font-semibold text-neutral-950 hover:bg-amber-400 active:scale-[0.98] transition-all cursor-pointer"
            >
              {editingTask ? 'Save Changes' : 'Add Slot'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
