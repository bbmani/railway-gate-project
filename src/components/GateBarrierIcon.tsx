'use client';

import type { GateState } from '@/types/gate';

interface GateBarrierIconProps {
  state: GateState;
  className?: string;
}

/**
 * Clean vector railway boom-barrier illustration:
 * - OPEN: boom lifted upright (-62deg)
 * - CLOSING_SOON: boom lowering (-26deg)
 * - CLOSED: boom horizontal (0deg) blocking road
 */
export function GateBarrierIcon({
  state,
  className = 'h-16 w-20',
}: GateBarrierIconProps) {
  const angle = state === 'OPEN' ? -62 : state === 'CLOSING_SOON' ? -26 : 0;

  return (
    <svg
      viewBox="0 0 96 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Ground line */}
      <rect x="6" y="60" width="84" height="4" rx="2" fill="currentColor" opacity="0.22" />

      {/* Boom barrier arm pivoting from (22, 46) */}
      <g
        style={{
          transformOrigin: '22px 46px',
          transform: `rotate(${angle}deg)`,
          transition: 'transform 500ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <rect x="20" y="42" width="66" height="8" rx="4" fill="#ffffff" fillOpacity="0.95" />
        <rect x="30" y="42" width="10" height="8" fill="#ef4444" />
        <rect x="50" y="42" width="10" height="8" fill="#ef4444" />
        <rect x="70" y="42" width="10" height="8" fill="#ef4444" />
      </g>

      {/* Pillar housing */}
      <rect x="13" y="34" width="18" height="28" rx="6" fill="#ffffff" fillOpacity="0.95" />
      <circle cx="22" cy="46" r="4.5" fill="#0f172a" fillOpacity="0.7" />

      {/* Signal lamp on top */}
      <rect x="18" y="18" width="8" height="16" rx="3" fill="#ffffff" fillOpacity="0.8" />
      <circle
        cx="22"
        cy="23"
        r="4"
        fill={
          state === 'OPEN'
            ? '#34d399'
            : state === 'CLOSING_SOON'
              ? '#fbbf24'
              : '#fb7185'
        }
      />
    </svg>
  );
}
