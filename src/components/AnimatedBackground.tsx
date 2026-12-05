'use client';

import type { GateState } from '@/types/gate';

interface AnimatedBackgroundProps {
  state: GateState;
}

const STATE_PALETTES: Record<
  GateState,
  {
    orb1: string;
    orb2: string;
    orb3: string;
    orb4: string;
  }
> = {
  OPEN: {
    orb1: 'bg-emerald-400/45 dark:bg-emerald-500/30',
    orb2: 'bg-cyan-400/40 dark:bg-teal-400/25',
    orb3: 'bg-sky-400/35 dark:bg-indigo-500/28',
    orb4: 'bg-teal-300/35 dark:bg-emerald-400/20',
  },
  CLOSING_SOON: {
    orb1: 'bg-amber-400/45 dark:bg-amber-500/30',
    orb2: 'bg-orange-400/40 dark:bg-orange-500/28',
    orb3: 'bg-rose-300/35 dark:bg-yellow-500/20',
    orb4: 'bg-yellow-300/35 dark:bg-rose-500/22',
  },
  CLOSED: {
    orb1: 'bg-rose-400/45 dark:bg-rose-600/32',
    orb2: 'bg-pink-400/38 dark:bg-fuchsia-600/25',
    orb3: 'bg-orange-400/32 dark:bg-red-500/25',
    orb4: 'bg-violet-400/30 dark:bg-indigo-600/25',
  },
};

/**
 * Animated liquid-aurora mesh backdrop.
 * Shifts palette smoothly with live gate state so the Liquid Glass tiles
 * refract rich, living depth behind every card.
 */
export function AnimatedBackground({ state }: AnimatedBackgroundProps) {
  const palette = STATE_PALETTES[state];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#eef3fa] transition-colors duration-1000 dark:bg-[#050811]"
    >
      {/* Base directional sheen */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/75 via-transparent to-sky-100/50 dark:from-slate-900/60 dark:via-[#060b16] dark:to-indigo-950/50" />

      {/* Drifting Liquid Aurora Orbs */}
      <div
        className={`aurora-orb-1 absolute -top-[18%] -left-[12%] h-[58vmax] w-[58vmax] rounded-full blur-[95px] transition-colors duration-1000 sm:blur-[120px] ${palette.orb1}`}
      />
      <div
        className={`aurora-orb-2 absolute top-[14%] -right-[16%] h-[52vmax] w-[52vmax] rounded-full blur-[95px] transition-colors duration-1000 sm:blur-[120px] ${palette.orb2}`}
      />
      <div
        className={`aurora-orb-3 absolute -bottom-[22%] left-[18%] h-[54vmax] w-[54vmax] rounded-full blur-[100px] transition-colors duration-1000 sm:blur-[130px] ${palette.orb3}`}
      />
      <div
        className={`aurora-orb-4 absolute top-[46%] left-[44%] h-[36vmax] w-[36vmax] rounded-full blur-[85px] transition-colors duration-1000 sm:blur-[110px] ${palette.orb4}`}
      />

      {/* Subtle fine mesh grid for crisp glass refraction depth */}
      <div
        className="absolute inset-0 opacity-[0.32] dark:opacity-[0.16]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(148, 163, 184, 0.35) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Soft top-edge luminance & bottom vignette */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/35 via-transparent to-slate-200/35 dark:from-white/[0.03] dark:via-transparent dark:to-black/45" />
    </div>
  );
}
