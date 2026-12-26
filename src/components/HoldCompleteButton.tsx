import React, { useEffect, useRef, useState } from 'react';
import { formatTimeShort, triggerHaptic } from '../lib/timeEngine';
import { playCompleteChime, unlockAudio } from '../lib/audioEngine';

interface HoldCompleteButtonProps {
  isCompleted: boolean;
  completedAtMs: number | null;
  accentHex: string;
  soundEnabled: boolean;
  isUrgent: boolean;
  onComplete: () => void;
  onUndo: () => void;
}

const HOLD_DURATION_MS = 1500;

const CONFETTI_PIECES = [
  { tx: '-88px', ty: '-74px', rot: '-42deg', color: '#6366f1' },
  { tx: '-54px', ty: '-104px', rot: '25deg', color: '#06b6d4' },
  { tx: '-16px', ty: '-112px', rot: '-18deg', color: '#10b981' },
  { tx: '24px', ty: '-108px', rot: '50deg', color: '#f59e0b' },
  { tx: '64px', ty: '-94px', rot: '-65deg', color: '#f97316' },
  { tx: '92px', ty: '-66px', rot: '38deg', color: '#fb7185' },
  { tx: '-72px', ty: '-30px', rot: '72deg', color: '#a78bfa' },
  { tx: '76px', ty: '-26px', rot: '-55deg', color: '#34d399' },
  { tx: '-38px', ty: '-78px', rot: '110deg', color: '#38bdf8' },
  { tx: '40px', ty: '-74px', rot: '-90deg', color: '#fbbf24' },
];

export const HoldCompleteButton: React.FC<HoldCompleteButtonProps> = ({
  isCompleted,
  completedAtMs,
  accentHex,
  soundEnabled,
  isUrgent,
  onComplete,
  onUndo,
}) => {
  const [holdProgress, setHoldProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [showCheckDraw, setShowCheckDraw] = useState(false);

  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const completedRef = useRef(false);

  const cancelHold = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    setHoldProgress(0);
    completedRef.current = false;
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const startHold = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (isCompleted || e.button !== 0) return;
    unlockAudio();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setHolding(true);
    completedRef.current = false;
    startRef.current = performance.now();
    triggerHaptic(10);

    const step = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / HOLD_DURATION_MS);
      setHoldProgress(pct);

      if (pct >= 1 && !completedRef.current) {
        completedRef.current = true;
        setHolding(false);
        setHoldProgress(0);
        setBurstKey((k) => k + 1);
        setShowCheckDraw(true);
        triggerHaptic([18, 40, 26]);
        if (soundEnabled) playCompleteChime();
        onComplete();
        return;
      }
      rafRef.current = window.requestAnimationFrame(step);
    };
    rafRef.current = window.requestAnimationFrame(step);
  };

  const activeFillColor = isUrgent ? '#ef4444' : accentHex;

  if (isCompleted) {
    return (
      <div className="relative w-full">
        {/* Expanding completion ripple + confetti burst overlay */}
        {burstKey > 0 && (
          <div
            key={burstKey}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
          >
            <span className="animate-complete-ripple absolute inset-0 rounded-2xl border-2 border-emerald-400/80" />
            <div className="relative">
              {CONFETTI_PIECES.map((piece, idx) => (
                <span
                  key={idx}
                  className="cadence-confetti-dot absolute block h-2.5 w-2.5 rounded-sm"
                  style={{
                    backgroundColor: piece.color,
                    ['--tx' as string]: piece.tx,
                    ['--ty' as string]: piece.ty,
                    ['--rot' as string]: piece.rot,
                  }}
                />
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            triggerHaptic(10);
            setShowCheckDraw(false);
            onUndo();
          }}
          className="relative w-full min-h-[58px] px-5 py-3.5 rounded-2xl flex items-center justify-center gap-2.5 text-sm sm:text-[15px] font-semibold bg-emerald-600 dark:bg-emerald-500 text-white dark:text-neutral-950 hover:bg-emerald-700 dark:hover:bg-emerald-400 active:scale-[0.98] transition-all cursor-pointer shadow-lg shadow-emerald-500/20"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
            <path
              d="M4.5 12.5L9.5 17.5L19.5 6.5"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={showCheckDraw ? 'animate-check-draw' : ''}
            />
          </svg>
          <span>
            Completed at {completedAtMs ? formatTimeShort(completedAtMs) : '--:--'}
          </span>
        </button>
        <p className="mt-2 text-center text-[11px] text-neutral-500 dark:text-neutral-400">
          Tap to undo while this window is still open.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full select-none touch-none">
      <button
        type="button"
        onPointerDown={startHold}
        onPointerUp={cancelHold}
        onPointerLeave={cancelHold}
        onPointerCancel={cancelHold}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!holding) {
              unlockAudio();
              setBurstKey((k) => k + 1);
              setShowCheckDraw(true);
              triggerHaptic([18, 40, 26]);
              if (soundEnabled) playCompleteChime();
              onComplete();
            }
          }
        }}
        aria-label="Hold for 1.5 seconds to complete task"
        style={{
          borderColor: holding ? activeFillColor : undefined,
          boxShadow: holding ? `0 0 24px -4px ${activeFillColor}` : undefined,
        }}
        className={`relative overflow-hidden w-full min-h-[58px] px-5 py-3.5 rounded-2xl flex flex-col items-center justify-center border border-neutral-300 dark:border-white/15 bg-neutral-950 dark:bg-white/[0.08] text-white font-semibold transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
          holding ? 'scale-[0.975]' : 'hover:bg-neutral-900 dark:hover:bg-white/[0.12]'
        }`}
      >
        {/* Glowing fill bar during 1.5s hold */}
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 pointer-events-none"
          style={{
            width: `${holdProgress * 100}%`,
            backgroundColor: activeFillColor,
            opacity: holding ? 0.92 : 0,
            transition: holding ? 'none' : 'opacity 180ms ease-out',
          }}
        />

        {/* Edge highlight progress bar at bottom */}
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-1 pointer-events-none"
          style={{
            width: `${holdProgress * 100}%`,
            background: '#ffffff',
            opacity: holding ? 0.9 : 0,
          }}
        />

        <span className="relative z-10 flex items-center gap-2 text-sm sm:text-[15px]">
          <span>{holding ? 'Keep Holding…' : 'Hold to Complete'}</span>
          <span className="font-tabular text-xs opacity-75">
            {holding ? `${Math.max(0.1, (1.5 * (1 - holdProgress))).toFixed(1)}s` : '1.5s'}
          </span>
        </span>
      </button>
    </div>
  );
};
