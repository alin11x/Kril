import { useId } from 'react';

interface ZelligePatternProps {
  className?: string;
  opacityClassName?: string;
}

/**
 * Subtle 8-point Moroccan zellige star geometric line pattern.
 * Designed as an architectural background texture at 4–6% opacity.
 */
export function ZelligePattern({
  className = '',
  opacityClassName = 'opacity-[0.05]',
}: ZelligePatternProps) {
  const patternId = useId();

  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${opacityClassName} ${className}`}
    >
      <defs>
        <pattern
          id={patternId}
          width="84"
          height="84"
          patternUnits="userSpaceOnUse"
        >
          {/* Outer tile frame */}
          <path
            d="M0 0H84V84H0Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.6"
            strokeOpacity="0.45"
          />
          {/* Primary rotated squares forming classic 8-point Moroccan star (Khatam) */}
          <rect
            x="21"
            y="21"
            width="42"
            height="42"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.9"
          />
          <rect
            x="21"
            y="21"
            width="42"
            height="42"
            transform="rotate(45 42 42)"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.9"
          />
          {/* Inner interlocking octagonal geometry */}
          <polygon
            points="42,24 54.7,29.3 60,42 54.7,54.7 42,60 29.3,54.7 24,42 29.3,29.3"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.65"
            strokeOpacity="0.7"
          />
          {/* Corner cross connectors */}
          <path
            d="M0 42H12M72 42H84M42 0V12M42 72V84"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.65"
            strokeOpacity="0.6"
          />
          <circle
            cx="42"
            cy="42"
            r="3.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.8"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}
