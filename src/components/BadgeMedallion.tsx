import type { BadgeDefinition } from '../types/fitness';

interface BadgeMedallionProps {
  badge: BadgeDefinition;
  unlocked: boolean;
  size?: number;
}

const TIER_RING: Record<BadgeDefinition['tier'], { outer: string; inner: string }> = {
  bronze: { outer: '#b45309', inner: '#f59e0b' },
  silver: { outer: '#64748b', inner: '#cbd5e1' },
  gold: { outer: '#ca8a04', inner: '#fde047' },
  platinum: { outer: '#0284c7', inner: '#7dd3fc' },
};

export function BadgeMedallion({ badge, unlocked, size = 64 }: BadgeMedallionProps) {
  const palette = TIER_RING[badge.tier];
  const strokeColor = unlocked ? palette.outer : 'currentColor';
  const accentFill = unlocked ? palette.inner : 'transparent';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={unlocked ? '' : 'opacity-35 text-[var(--text-muted)]'}
    >
      {/* Outer octagonal athletic crest */}
      <polygon
        points="22,6 42,6 58,22 58,42 42,58 22,58 6,42 6,22"
        stroke={strokeColor}
        strokeWidth="2.5"
        fill={unlocked ? 'var(--bg-subtle)' : 'none'}
      />
      <circle
        cx="32"
        cy="32"
        r="20"
        stroke={strokeColor}
        strokeWidth="1.5"
        strokeDasharray={unlocked ? undefined : '3 3'}
      />

      {badge.glyph === 'stride' && (
        <path
          d="M23 40L29 24L35 34L41 22"
          stroke={strokeColor}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {badge.glyph === 'target' && (
        <>
          <circle cx="32" cy="32" r="11" stroke={strokeColor} strokeWidth="2.2" />
          <circle cx="32" cy="32" r="4.5" fill={unlocked ? palette.outer : 'none'} stroke={strokeColor} strokeWidth="2" />
        </>
      )}

      {badge.glyph === 'tenk' && (
        <>
          <polygon
            points="32,17 36,27 47,27 38,34 41,45 32,38 23,45 26,34 17,27 28,27"
            fill={accentFill}
            stroke={strokeColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </>
      )}

      {badge.glyph === 'flame' && (
        <path
          d="M32 17C36 23 41 27 41 34C41 39.5 36.9 44 32 44C27.1 44 23 39.5 23 34C23 30 25 27 27.5 24.5C28 28 30 29.5 31 29.5C30 25 31 20.5 32 17Z"
          fill={accentFill}
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      {badge.glyph === 'streak' && (
        <path
          d="M20 38L27 31L33 36L44 23M44 23H36M44 23V31"
          stroke={strokeColor}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {badge.glyph === 'scale' && (
        <>
          <rect x="20" y="20" width="24" height="24" rx="4" stroke={strokeColor} strokeWidth="2.2" />
          <path d="M26 29C28 26 36 26 38 29" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
          <line x1="32" y1="30" x2="35" y2="25" stroke={strokeColor} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {badge.glyph === 'drop' && (
        <>
          <path
            d="M32 18V42M32 42L24 34M32 42L40 34"
            stroke={strokeColor}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="22" y1="46" x2="42" y2="46" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {badge.glyph === 'circuit' && (
        <>
          <circle cx="24" cy="24" r="4" fill={accentFill} stroke={strokeColor} strokeWidth="2" />
          <circle cx="40" cy="24" r="4" fill={accentFill} stroke={strokeColor} strokeWidth="2" />
          <circle cx="32" cy="40" r="4" fill={accentFill} stroke={strokeColor} strokeWidth="2" />
          <path d="M27.5 26L36.5 26M26 27.5L30.5 36.5M38 27.5L33.5 36.5" stroke={strokeColor} strokeWidth="1.8" />
        </>
      )}
    </svg>
  );
}
