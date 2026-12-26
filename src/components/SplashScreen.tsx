import React, { useEffect, useState } from 'react';
import { DevilEmblem } from './DevilEmblem';

interface SplashScreenProps {
  onDone: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDone }) => {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 600);
    const doneTimer = window.setTimeout(() => onDone(), 940);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white dark:bg-black transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        fading ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Subtle crimson ambient splash aura */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 46%, rgba(239, 68, 68, 0.22), rgba(249, 115, 22, 0.08) 34%, transparent 64%)',
        }}
      />

      <div className="relative flex flex-col items-center gap-4 animate-splash-morph">
        <div
          style={{ filter: 'drop-shadow(0 0 28px rgba(239, 68, 68, 0.42))' }}
          className="relative"
        >
          <DevilEmblem className="w-28 h-28" showHalo />
        </div>

        <div className="flex flex-col items-center gap-1">
          <span className="text-xl font-semibold tracking-tight text-neutral-950 dark:text-neutral-50">
            Cadence
          </span>
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            Strict time-window discipline
          </span>
        </div>
      </div>
    </div>
  );
};
