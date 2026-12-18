'use client';

import { useId } from 'react';

interface LiveFireProps {
  size?: number;
  className?: string;
}

/**
 * Crisp flame logo silhouette filled with a live animated fire effect
 * (rising heat waves, glowing inner core, and micro-sparks).
 */
export function LiveFire({ size = 18, className = '' }: LiveFireProps) {
  const uid = useId().replace(/:/g, '');
  const clipId = `flame-clip-${uid}`;
  const gradId = `flame-grad-${uid}`;
  const coreId = `flame-core-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 overflow-visible ${className}`}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M12.4 2.2c.6 2.8 4.6 5.2 4.6 9.8a5.5 5.5 0 1 1-11 0c0-2.3 1.1-4.5 2.6-6.2.4 1.6 1.6 2.5 2.8 2.7-.5-2.1 0-4.3 1-6.3Z" />
        </clipPath>

        <linearGradient id={gradId} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#ff3b00" />
          <stop offset="45%" stopColor="#ff7a18" />
          <stop offset="85%" stopColor="#ffd043" />
          <stop offset="100%" stopColor="#fff4b8" />
        </linearGradient>

        <radialGradient id={coreId} cx="50%" cy="76%" r="48%">
          <stop offset="0%" stopColor="#fffbe6" stopOpacity="1" />
          <stop offset="55%" stopColor="#ffd24c" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#ff6a00" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Clipped flame logo body with living fire layers inside */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="4" y="1" width="16" height="20" fill={`url(#${gradId})`} />

        {/* Rising flame tongue wave */}
        <path
          className="animate-flame-wave"
          d="M5 18c1.5-3 3.5-4.5 5-8 1 2 2 2.8 3.2 2.5.4-2.2 1.4-4 2.3-5.5 1.8 3.2 2.5 6 2.5 11H5Z"
          fill="#ff9e2c"
          opacity="0.7"
        />

        {/* White-hot inner core */}
        <ellipse
          className="animate-flame-core"
          cx="11.5"
          cy="14.2"
          rx="3.4"
          ry="4.2"
          fill={`url(#${coreId})`}
        />
      </g>

      {/* Crisp flame logo rim */}
      <path
        d="M12.4 2.2c.6 2.8 4.6 5.2 4.6 9.8a5.5 5.5 0 1 1-11 0c0-2.3 1.1-4.5 2.6-6.2.4 1.6 1.6 2.5 2.8 2.7-.5-2.1 0-4.3 1-6.3Z"
        stroke="rgba(255, 190, 95, 0.75)"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />

      {/* Rising sparks from the flame tip */}
      <circle className="animate-spark-1" cx="11.5" cy="3.5" r="0.8" fill="#ffd86b" />
      <circle className="animate-spark-2" cx="14.2" cy="5.2" r="0.65" fill="#ff9436" />
    </svg>
  );
}
