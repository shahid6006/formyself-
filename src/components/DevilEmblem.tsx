import React from 'react';

interface DevilEmblemProps {
  className?: string;
  showHalo?: boolean;
}

/**
 * Custom geometric Devil / Horned Emblem SVG used across
 * TopBar, SplashScreen, and Install / Get Android App modal.
 */
export const DevilEmblem: React.FC<DevilEmblemProps> = ({
  className = 'w-12 h-12',
  showHalo = false,
}) => {
  return (
    <svg
      viewBox="0 0 128 128"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="devilHornGrad" x1="28" y1="16" x2="100" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="48%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
      </defs>

      {showHalo && (
        <circle
          cx="64"
          cy="66"
          r="56"
          strokeWidth="1.75"
          strokeDasharray="4 7"
          className="stroke-red-500/35 dark:stroke-red-400/30"
        />
      )}

      {/* Twin curved geometric horns & sharp horned mask */}
      <path
        d="M28.5 24 C27 41 33 53 41.5 58 L38.5 68.5 L64 103.5 L89.5 68.5 L86.5 58 C95 53 101 41 99.5 24 C89 34.5 83 39.5 77 42.5 L64 39 L51 42.5 C45 39.5 39 34.5 28.5 24 Z"
        className="fill-neutral-950 dark:fill-[#111116]"
        stroke="url(#devilHornGrad)"
        strokeWidth="5.2"
        strokeLinejoin="round"
      />

      {/* Sharp angular brow crest */}
      <path
        d="M47 46.5 L64 55 L81 46.5"
        stroke="url(#devilHornGrad)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Glowing angular eyes */}
      <polygon points="46,62.5 59.5,67.5 55,72.5 47.5,69" fill="url(#devilHornGrad)" />
      <polygon points="82,62.5 68.5,67.5 73,72.5 80.5,69" fill="url(#devilHornGrad)" />

      {/* Precision diamond core */}
      <polygon
        points="64,76 69,84 64,92 59,84"
        fill="none"
        className="stroke-neutral-100"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="64" cy="84" r="1.9" fill="#F97316" />
    </svg>
  );
};
