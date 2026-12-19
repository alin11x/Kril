import { useId, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { Language } from '../../types';

export type KrilLogoVariant = 'mark' | 'horizontal' | 'stacked';
export type KrilLogoTheme = 'auto' | 'light' | 'dark' | 'mono';
export type KrilLogoSize = number | 'sm' | 'md' | 'lg' | 'xl';
export type KrilMonoTone = 'navy' | 'white' | 'volt';

export interface KrilLogoProps {
  variant?: KrilLogoVariant;
  theme?: KrilLogoTheme;
  monoTone?: KrilMonoTone;
  size?: KrilLogoSize;
  animated?: boolean;
  language?: Language;
  showArabicLockup?: boolean;
  showTagline?: boolean;
  className?: string;
}

const SIZE_MAP: Record<Exclude<KrilLogoSize, number>, number> = {
  sm: 24,
  md: 30,
  lg: 42,
  xl: 56,
};

function resolveMarkPixels(size: KrilLogoSize | undefined): number {
  if (typeof size === 'number') return size;
  return SIZE_MAP[size ?? 'md'];
}

interface ResolvedPalette {
  stem: string;
  upperArrow: string;
  lowerArrow: string;
  star: string;
  wordPrimary: string;
  wordAccent: string;
  dotFill: string;
  dotStroke: string;
  arabicFill: string;
  arabicDots: string;
  badgeBg?: string;
}

function getPaletteClasses(
  theme: KrilLogoTheme,
  monoTone: KrilMonoTone
): {
  stemClass: string;
  upperArrowClass: string;
  lowerArrowClass: string;
  starClass: string;
  wordPrimaryClass: string;
  wordAccentClass: string;
  dotFillClass: string;
  dotStrokeClass: string;
  arabicFillClass: string;
  arabicDotsClass: string;
} {
  if (theme === 'mono') {
    const toneClass =
      monoTone === 'white'
        ? 'text-[#f7fafc]'
        : monoTone === 'volt'
          ? 'text-[#dbff00]'
          : 'text-[#102c40]';
    const subtleClass =
      monoTone === 'white'
        ? 'text-[#f7fafc]/80'
        : monoTone === 'volt'
          ? 'text-[#dbff00]/85'
          : 'text-[#102c40]/80';

    return {
      stemClass: toneClass,
      upperArrowClass: toneClass,
      lowerArrowClass: subtleClass,
      starClass: toneClass,
      wordPrimaryClass: toneClass,
      wordAccentClass: toneClass,
      dotFillClass: toneClass,
      dotStrokeClass: 'stroke-none',
      arabicFillClass: toneClass,
      arabicDotsClass: toneClass,
    };
  }

  if (theme === 'dark') {
    return {
      stemClass: 'text-[#f7fafc]',
      upperArrowClass: 'text-[#a3f5e6]',
      lowerArrowClass: 'text-[#f7fafc]',
      starClass: 'text-[#dbff00]',
      wordPrimaryClass: 'text-[#f7fafc]',
      wordAccentClass: 'text-[#dbff00]',
      dotFillClass: 'text-[#dbff00]',
      dotStrokeClass: 'stroke-none',
      arabicFillClass: 'text-[#a3f5e6]',
      arabicDotsClass: 'text-[#dbff00]',
    };
  }

  if (theme === 'light') {
    return {
      stemClass: 'text-[#102c40]',
      upperArrowClass: 'text-[#14907f]',
      lowerArrowClass: 'text-[#102c40]',
      starClass: 'text-[#dbff00]',
      wordPrimaryClass: 'text-[#102c40]',
      wordAccentClass: 'text-[#14907f]',
      dotFillClass: 'text-[#dbff00]',
      dotStrokeClass: 'stroke-[#102c40]',
      arabicFillClass: 'text-[#102c40]',
      arabicDotsClass: 'text-[#14907f]',
    };
  }

  // theme === 'auto' (follows html.dark)
  return {
    stemClass: 'text-[#102c40] dark:text-[#f7fafc]',
    upperArrowClass: 'text-[#14907f] dark:text-[#a3f5e6]',
    lowerArrowClass: 'text-[#102c40] dark:text-[#f7fafc]',
    starClass: 'text-[#dbff00]',
    wordPrimaryClass: 'text-[#102c40] dark:text-[#f7fafc]',
    wordAccentClass: 'text-[#14907f] dark:text-[#dbff00]',
    dotFillClass: 'text-[#dbff00]',
    dotStrokeClass: 'stroke-[#102c40] dark:stroke-transparent',
    arabicFillClass: 'text-[#102c40] dark:text-[#a3f5e6]',
    arabicDotsClass: 'text-[#14907f] dark:text-[#dbff00]',
  };
}

/**
 * Direction A (Chosen): Geometric Exchange-K Monogram ("Hand-Off K")
 * 32x32 architectural grid, 2px optical corner rounding, 45° diagonals as
 * two opposing hand-off arrows passing a subtle 8-point zellige star object.
 */
export function DirectionAMonogram({
  size = 32,
  theme = 'auto',
  monoTone = 'navy',
  animated = false,
  hovered = false,
  className = '',
}: {
  size?: number;
  theme?: KrilLogoTheme;
  monoTone?: KrilMonoTone;
  animated?: boolean;
  hovered?: boolean;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = animated && !prefersReducedMotion;
  const clipId = useId();
  const palette = getPaletteClasses(theme, monoTone);

  const springTransition = {
    type: 'spring' as const,
    stiffness: 380,
    damping: 22,
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 overflow-visible ${className}`}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="0" y="0" width="32" height="32" rx="4" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* Clean Vertical Stem with subtle negative-space zellige waist facet */}
        <motion.path
          d="M 4 5.8 C 4 4.8 4.8 4 5.8 4 H 7.2 C 8.2 4 9 4.8 9 5.8 V 12.2 L 7.6 13.7 C 6.8 14.5 6.8 17.5 7.6 18.3 L 9 19.8 V 26.2 C 9 27.2 8.2 28 7.2 28 H 5.8 C 4.8 28 4 27.2 4 26.2 Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="0.7"
          strokeLinejoin="round"
          className={palette.stemClass}
          initial={
            shouldAnimate
              ? { pathLength: 0, fillOpacity: 0, opacity: 0.4 }
              : false
          }
          animate={{ pathLength: 1, fillOpacity: 1, opacity: 1 }}
          transition={{
            pathLength: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
            fillOpacity: { duration: 0.35, delay: 0.25, ease: 'easeOut' },
            opacity: { duration: 0.2 },
          }}
        />

        {/* Upper 45° Hand-Off Arrow (↗ Lending / Outbound) */}
        <g transform="translate(14.8 15.8) rotate(-45)">
          <motion.path
            d="M 2.6 -1.5 C 2.6 -1.85 2.9 -2.1 3.3 -2.1 H 11.4 V -4.5 C 11.4 -5.1 12.1 -5.4 12.6 -5.0 L 16.4 -0.6 C 16.8 -0.25 16.8 0.25 16.4 0.6 L 12.6 5.0 C 12.1 5.4 11.4 5.1 11.4 4.5 V 2.1 H 3.3 C 2.9 2.1 2.6 1.85 2.6 1.5 Z"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="0.65"
            strokeLinejoin="round"
            className={palette.upperArrowClass}
            initial={
              shouldAnimate
                ? { pathLength: 0, fillOpacity: 0, x: -2.5 }
                : false
            }
            animate={
              !prefersReducedMotion && hovered
                ? { pathLength: 1, fillOpacity: 1, x: 1.5 }
                : { pathLength: 1, fillOpacity: 1, x: 0 }
            }
            transition={
              hovered
                ? springTransition
                : {
                    pathLength: { duration: 0.6, delay: 0.06, ease: [0.16, 1, 0.3, 1] },
                    fillOpacity: { duration: 0.32, delay: 0.28, ease: 'easeOut' },
                    x: { duration: 0.6, delay: 0.06, ease: [0.16, 1, 0.3, 1] },
                  }
            }
          />
        </g>

        {/* Lower 45° Hand-Off Arrow (↖ Returning / Inbound) */}
        <g transform="translate(14.8 16.2) rotate(45)">
          <motion.path
            d="M 16.4 -1.5 C 16.4 -1.85 16.1 -2.1 15.7 -2.1 H 7.6 V -4.5 C 7.6 -5.1 6.9 -5.4 6.4 -5.0 L 2.3 -0.6 C 1.9 -0.25 1.9 0.25 2.3 0.6 L 6.4 5.0 C 6.9 5.4 7.6 5.1 7.6 4.5 V 2.1 H 15.7 C 16.1 2.1 16.4 1.85 16.4 1.5 Z"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="0.65"
            strokeLinejoin="round"
            className={palette.lowerArrowClass}
            initial={
              shouldAnimate
                ? { pathLength: 0, fillOpacity: 0, x: 2.5 }
                : false
            }
            animate={
              !prefersReducedMotion && hovered
                ? { pathLength: 1, fillOpacity: 1, x: -1.5 }
                : { pathLength: 1, fillOpacity: 1, x: 0 }
            }
            transition={
              hovered
                ? springTransition
                : {
                    pathLength: { duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] },
                    fillOpacity: { duration: 0.32, delay: 0.3, ease: 'easeOut' },
                    x: { duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] },
                  }
            }
          />
        </g>

        {/* Central Passed Object: Subtle 8-Point Moroccan Zellige Star */}
        <motion.g
          style={{ transformOrigin: '11.6px 16px' }}
          initial={shouldAnimate ? { scale: 0, rotate: -45 } : false}
          animate={
            !prefersReducedMotion && hovered
              ? { scale: [1, 1.24, 1], rotate: 45 }
              : { scale: 1, rotate: 0 }
          }
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <rect
            x="9.5"
            y="13.9"
            width="4.2"
            height="4.2"
            rx="0.45"
            fill="currentColor"
            className={palette.starClass}
          />
          <rect
            x="9.5"
            y="13.9"
            width="4.2"
            height="4.2"
            rx="0.45"
            transform="rotate(45 11.6 16)"
            fill="currentColor"
            className={palette.starClass}
          />
        </motion.g>
      </g>
    </svg>
  );
}

/**
 * Direction B (Explored Alternative): Speech-Bubble / Map-Pin Hybrid Mark
 */
export function DirectionBBubblePin({
  size = 32,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M 16 3 C 9.37 3 4 8.2 4 14.6 C 4 19.3 6.85 23.35 11.2 25.15 L 15.1 29.15 C 15.6 29.66 16.4 29.66 16.9 29.15 L 20.8 25.15 C 25.15 23.35 28 19.3 28 14.6 C 28 8.2 22.63 3 16 3 Z"
        fill="#102c40"
        stroke="#a3f5e6"
        strokeWidth="1.5"
      />
      <rect x="11" y="9.2" width="3" height="11.2" rx="1.4" fill="#f7fafc" />
      <path
        d="M 14.8 14.8 L 20.2 9.4 C 20.7 8.9 21.5 8.9 22 9.4 L 22.3 9.7 C 22.8 10.2 22.8 11 22.3 11.5 L 18.2 15.6 L 22.3 19.7 C 22.8 20.2 22.8 21 22.3 21.5 L 22 21.8 C 21.5 22.3 20.7 22.3 20.2 21.8 L 14.8 16.4 Z"
        fill="#dbff00"
      />
      <circle cx="12.5" cy="6.8" r="1.4" fill="#dbff00" />
    </svg>
  );
}

/**
 * Direction C (Explored Alternative): Pure Lowercase Wordmark with Custom r-i Ligature
 */
export function DirectionCLigature({
  height = 32,
  className = '',
}: {
  height?: number;
  className?: string;
}) {
  const width = Math.round((height * 108) / 36);
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 108 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* k */}
      <path
        d="M 8 6.5 C 8 5.4 8.9 4.5 10 4.5 H 12 C 13.1 4.5 14 5.4 14 6.5 V 17.5 L 22.6 11.4 H 28.4 L 19.4 18.7 L 29 28.5 H 23 L 15.6 20.8 L 14 22.1 V 26.5 C 14 27.6 13.1 28.5 12 28.5 H 10 C 8.9 28.5 8 27.6 8 26.5 Z"
        fill="currentColor"
      />
      {/* connected r -> i ligature bridge */}
      <path
        d="M 33 13.5 C 33 12.4 33.9 11.5 35 11.5 H 37 C 38.1 11.5 39 12.4 39 13.5 V 15 C 41.2 12.2 44.6 11 49.5 11 C 55.6 11 59.5 14.5 59.5 20.2 V 26.5 C 59.5 27.6 58.6 28.5 57.5 28.5 H 55.5 C 54.4 28.5 53.5 27.6 53.5 26.5 V 20.5 C 53.5 17.3 51.5 15.6 48.2 15.6 C 43.2 15.6 39 18.2 39 22.8 V 26.5 C 39 27.6 38.1 28.5 37 28.5 H 35 C 33.9 28.5 33 27.6 33 26.5 Z"
        fill="currentColor"
      />
      <circle cx="56.5" cy="7" r="3.2" fill="#dbff00" />
      {/* l */}
      <rect x="67" y="4.5" width="5.8" height="24" rx="2" fill="#dbff00" />
      {/* subtle zellige terminal diamond */}
      <rect
        x="79"
        y="22.5"
        width="5"
        height="5"
        rx="1"
        transform="rotate(45 81.5 25)"
        fill="#a3f5e6"
      />
    </svg>
  );
}

/**
 * Pure SVG Geometric Wordmark ("kril")
 * Custom Clash Display-proportioned vector lettering (-0.03em tracking),
 * volt circle i-dot, and accent lowercase l.
 */
function KrilWordmarkSvg({
  height,
  theme,
  monoTone,
  animated,
  hovered,
}: {
  height: number;
  theme: KrilLogoTheme;
  monoTone: KrilMonoTone;
  animated: boolean;
  hovered: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();
  const palette = getPaletteClasses(theme, monoTone);
  const width = Math.round((height * 66) / 34);

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 66 34"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0 overflow-visible"
    >
      {/* k */}
      <motion.path
        d="M 1.5 6.4 C 1.5 5.4 2.3 4.6 3.3 4.6 H 4.7 C 5.7 4.6 6.5 5.4 6.5 6.4 V 18.5 L 15.6 12.1 C 16.2 11.7 16.9 11.5 17.6 11.5 H 21.6 C 22.3 11.5 22.6 12.4 22 12.8 L 13.4 19.6 L 22.6 27.6 C 23.2 28.1 22.8 29 22 29 H 17.4 C 16.7 29 16 28.7 15.5 28.2 L 8.5 21.5 L 6.5 23 V 27.2 C 6.5 28.2 5.7 29 4.7 29 H 3.3 C 2.3 29 1.5 28.2 1.5 27.2 Z"
        fill="currentColor"
        className={palette.wordPrimaryClass}
        initial={animated && !prefersReducedMotion ? { opacity: 0, y: 4 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
      />

      {/* r */}
      <motion.path
        d="M 25.8 13.3 C 25.8 12.3 26.6 11.5 27.6 11.5 H 28.9 C 29.8 11.5 30.6 12.2 30.6 13.1 V 14.8 C 32.1 12.4 34.8 11.3 37.9 11.3 H 39.8 C 40.7 11.3 41.5 12 41.5 13 V 14.4 C 41.5 15.3 40.8 16 39.9 16 H 37.7 C 33.4 16 30.7 18.1 30.7 22.3 V 27.2 C 30.7 28.2 29.9 29 28.9 29 H 27.6 C 26.6 29 25.8 28.2 25.8 27.2 Z"
        fill="currentColor"
        className={palette.wordPrimaryClass}
        initial={animated && !prefersReducedMotion ? { opacity: 0, y: 4 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
      />

      {/* i stem */}
      <motion.rect
        x="44.8"
        y="11.5"
        width="4.9"
        height="17.5"
        rx="1.7"
        fill="currentColor"
        className={palette.wordPrimaryClass}
        initial={animated && !prefersReducedMotion ? { opacity: 0, y: 4 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
      />

      {/* Volt circle i-dot (pulses once on hover) */}
      <motion.circle
        cx="47.25"
        cy="6.8"
        r="2.85"
        fill="currentColor"
        strokeWidth="1.05"
        className={`${palette.dotFillClass} ${palette.dotStrokeClass}`}
        style={{ transformOrigin: '47.25px 6.8px' }}
        initial={animated && !prefersReducedMotion ? { scale: 0, opacity: 0 } : false}
        animate={
          !prefersReducedMotion && hovered
            ? { scale: [1, 1.42, 1], opacity: 1 }
            : { scale: 1, opacity: 1 }
        }
        transition={
          hovered
            ? { duration: 0.38, ease: [0.16, 1, 0.3, 1] }
            : { duration: 0.4, delay: 0.22, ease: [0.16, 1, 0.3, 1] }
        }
      />

      {/* Accent lowercase l */}
      <motion.rect
        x="55.2"
        y="4.6"
        width="5"
        height="24.4"
        rx="1.7"
        fill="currentColor"
        className={palette.wordAccentClass}
        initial={animated && !prefersReducedMotion ? { opacity: 0, y: 4 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}

/**
 * Heavy Geometric Arabic Lockup ("كري")
 * Pure vector paths for Darija bilingual lockup.
 */
function ArabicKriLockupSvg({
  height,
  theme,
  monoTone,
}: {
  height: number;
  theme: KrilLogoTheme;
  monoTone: KrilMonoTone;
}) {
  const palette = getPaletteClasses(theme, monoTone);
  const width = Math.round((height * 54) / 34);

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 54 34"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="كري"
      className="shrink-0 overflow-visible"
    >
      {/* ك + ر */}
      <path
        d="M 50.5 6.8 L 38.2 11.4 L 46.2 16.4 V 21.8 H 32.8 C 32.8 25.8 29.4 28.4 24.4 28.4"
        stroke="currentColor"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={palette.arabicFillClass}
      />
      {/* ر shoulder */}
      <path
        d="M 32.8 18.2 V 21.8"
        stroke="currentColor"
        strokeWidth="4.2"
        strokeLinecap="round"
        className={palette.arabicFillClass}
      />
      {/* ي */}
      <path
        d="M 19.6 15.4 C 17 14.2 14.4 15.2 14.4 17.5 C 14.4 19.6 19.8 20.6 19.8 23.8 C 19.8 27 16.8 28.8 11.4 28.8 C 6.6 28.8 4.2 26.2 4.2 22.6"
        stroke="currentColor"
        strokeWidth="4.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={palette.arabicFillClass}
      />
      {/* ي double geometric dots */}
      <circle cx="9.6" cy="32.2" r="1.9" fill="currentColor" className={palette.arabicDotsClass} />
      <circle cx="15" cy="32.2" r="1.9" fill="currentColor" className={palette.arabicDotsClass} />
    </svg>
  );
}

/**
 * Main KriL Brand Component
 */
export function KrilLogo({
  variant = 'horizontal',
  theme = 'auto',
  monoTone = 'navy',
  size = 'md',
  animated = false,
  language,
  showArabicLockup,
  showTagline = false,
  className = '',
}: KrilLogoProps) {
  const [hovered, setHovered] = useState(false);
  const markPx = resolveMarkPixels(size);
  const wordHeight = Math.round(markPx * 1.04);
  const arabicHeight = Math.round(markPx * 0.94);
  const displayArabic = showArabicLockup ?? language === 'darija';

  const taglineClass =
    theme === 'dark'
      ? 'text-[#a3f5e6]'
      : theme === 'light'
        ? 'text-[#14907f]'
        : theme === 'mono'
          ? monoTone === 'white'
            ? 'text-[#f7fafc]/80'
            : monoTone === 'volt'
              ? 'text-[#dbff00]/90'
              : 'text-[#102c40]/80'
          : 'text-[#14907f] dark:text-[#a3f5e6]';

  const dividerClass =
    theme === 'dark'
      ? 'bg-white/25'
      : theme === 'light'
        ? 'bg-[#102c40]/20'
        : theme === 'mono'
          ? monoTone === 'white'
            ? 'bg-[#f7fafc]/30'
            : monoTone === 'volt'
              ? 'bg-[#dbff00]/35'
              : 'bg-[#102c40]/25'
          : 'bg-[#102c40]/20 dark:bg-white/25';

  return (
    <motion.span
      dir="ltr"
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      className={`inline-flex ${
        variant === 'stacked'
          ? 'flex-col items-center text-center'
          : 'items-center'
      } select-none ${className}`}
      style={{
        gap:
          variant === 'stacked'
            ? Math.max(6, Math.round(markPx * 0.24))
            : Math.max(7, Math.round(markPx * 0.28)),
      }}
      role="img"
      aria-label={displayArabic ? 'KriL — كري' : 'KriL'}
    >
      <DirectionAMonogram
        size={markPx}
        theme={theme}
        monoTone={monoTone}
        animated={animated}
        hovered={hovered}
      />

      {variant !== 'mark' && (
        <span
          className={`inline-flex ${
            variant === 'stacked' ? 'flex-col items-center' : 'items-center'
          }`}
          style={{
            gap:
              variant === 'stacked'
                ? Math.max(4, Math.round(markPx * 0.14))
                : Math.max(8, Math.round(markPx * 0.3)),
          }}
        >
          <span
            className="inline-flex items-center"
            style={{ gap: Math.max(7, Math.round(markPx * 0.26)) }}
          >
            <KrilWordmarkSvg
              height={wordHeight}
              theme={theme}
              monoTone={monoTone}
              animated={animated}
              hovered={hovered}
            />
            {displayArabic && (
              <>
                <span
                  aria-hidden="true"
                  className={`w-px shrink-0 ${dividerClass}`}
                  style={{ height: Math.round(markPx * 0.68) }}
                />
                <ArabicKriLockupSvg
                  height={arabicHeight}
                  theme={theme}
                  monoTone={monoTone}
                />
              </>
            )}
          </span>

          {showTagline && (
            <span
              className={`font-mono uppercase tracking-[0.14em] font-bold ${taglineClass}`}
              style={{ fontSize: Math.max(9, Math.round(markPx * 0.24)) }}
            >
              Li 3andek ynf3 ghirek
            </span>
          )}
        </span>
      )}
    </motion.span>
  );
}

/**
 * Helper used by OG image / static SVG asset inspection
 */
export const KRIL_BRAND_COLORS: readonly {
  name: string;
  hex: string;
  role: string;
  contrastNote: string;
}[] = [
  {
    name: 'KriL Navy',
    hex: '#102c40',
    role: 'Primary structure & light-mode ink',
    contrastNote: '14.3:1 on #f7fafc (AAA)',
  },
  {
    name: 'KriL Volt',
    hex: '#dbff00',
    role: 'Signature dot, CTA & passed-object accent',
    contrastNote: '13.6:1 on #102c40 (AAA)',
  },
  {
    name: 'Zellige Mint',
    hex: '#a3f5e6',
    role: 'Glass highlights & dark-mode hand-off stroke',
    contrastNote: '12.9:1 on #071520 (AAA)',
  },
  {
    name: 'Foam Canvas',
    hex: '#f7fafc',
    role: 'Light canvas & dark-mode primary wordmark',
    contrastNote: '17.6:1 on #071520 (AAA)',
  },
  {
    name: 'Abyssal Deep',
    hex: '#071520',
    role: 'Dark surface & favicon/OG ground',
    contrastNote: 'Base dark ground (AAA w/ Foam/Volt)',
  },
];

export const KRIL_PALETTE: ResolvedPalette = {
  stem: '#f7fafc',
  upperArrow: '#a3f5e6',
  lowerArrow: '#f7fafc',
  star: '#dbff00',
  wordPrimary: '#f7fafc',
  wordAccent: '#dbff00',
  dotFill: '#dbff00',
  dotStroke: 'none',
  arabicFill: '#a3f5e6',
  arabicDots: '#dbff00',
};
