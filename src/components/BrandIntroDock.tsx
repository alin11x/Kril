import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { COPY } from '../i18n/translations';
import type { Language } from '../types';
import { KrilGlyphL, KrilWordmark } from './brand/KrilWordmark';

interface BrandIntroDockProps {
  language: Language;
  targetId: string;
  onDockStart: () => void;
  onComplete: () => void;
}

type IntroPhase =
  | 'waiting-fonts'
  | 'reveal'
  | 'hold'
  | 'collapse'
  | 'dock'
  | 'handoff'
  | 'reduced-in'
  | 'reduced-out';

interface DockTransform {
  x: number;
  y: number;
  scale: number;
}

interface CollapseMetrics {
  tailWidth: number;
  spaceWidth: number;
}

const KRIL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

// Split by Latin letters only; spaces render as non-animated gaps.
const TAIL_TOKENS: readonly { char: string; delay: number | null }[] = [
  { char: 'i', delay: 0.345 },
  { char: ' ', delay: null },
  { char: 'b', delay: 0.39 },
  { char: 'g', delay: 0.435 },
  { char: 'h', delay: 0.48 },
  { char: 'i', delay: 0.525 },
  { char: 't', delay: 0.57 },
  { char: 'i', delay: 0.615 },
];

export function BrandIntroDock({
  language,
  targetId,
  onDockStart,
  onComplete,
}: BrandIntroDockProps) {
  const prefersReducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<IntroPhase>('waiting-fonts');
  const [collapseMetrics, setCollapseMetrics] = useState<CollapseMetrics | null>(
    null
  );
  const [dockTransform, setDockTransform] = useState<DockTransform>({
    x: 0,
    y: 0,
    scale: 1,
  });
  const [missingTarget, setMissingTarget] = useState(false);

  const lockupRef = useRef<HTMLDivElement | null>(null);
  const tailRef = useRef<HTMLSpanElement | null>(null);
  const spaceRef = useRef<HTMLSpanElement | null>(null);
  const completedRef = useRef(false);
  const onDockStartRef = useRef(onDockStart);
  const onCompleteRef = useRef(onComplete);
  onDockStartRef.current = onDockStart;
  onCompleteRef.current = onComplete;

  const t = COPY[language];

  const finishImmediately = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onDockStartRef.current();
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finishImmediately();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finishImmediately]);

  useEffect(() => {
    let cancelled = false;
    const timers: number[] = [];

    const addTimer = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(id);
    };

    const startTimeline = () => {
      if (cancelled || completedRef.current) return;

      const reduced =
        prefersReducedMotion ||
        (typeof window !== 'undefined' &&
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches);

      if (reduced) {
        setPhase('reduced-in');
        addTimer(() => {
          onDockStartRef.current();
          setPhase('reduced-out');
        }, 300);
        addTimer(() => {
          if (!completedRef.current) {
            completedRef.current = true;
            onCompleteRef.current();
          }
        }, 550);
        return;
      }

      // 0.00-0.90s: reveal "Kri" then staggered "Li bghiti"
      setPhase('reveal');

      // 0.90-1.45s: HOLD — L foot draws under phrase + volt dot pulses
      addTimer(() => {
        setPhase('hold');
      }, 900);

      // 1.45-2.05s: COLLAPSE — measure tail & space, animate width to 0
      addTimer(() => {
        const tailWidth = tailRef.current?.getBoundingClientRect().width ?? 0;
        const spaceWidth = spaceRef.current?.getBoundingClientRect().width ?? 0;
        setCollapseMetrics({ tailWidth, spaceWidth });
        setPhase('collapse');
      }, 1450);

      // 2.05-2.60s: DOCK — measure collapsed KriL rect AFTER collapse finishes
      addTimer(() => {
        const sourceEl = lockupRef.current;
        const targetEl = document.getElementById(targetId);

        if (sourceEl && targetEl) {
          const s = sourceEl.getBoundingClientRect();
          const dst = targetEl.getBoundingClientRect();
          if (s.height > 0 && dst.height > 0 && dst.width > 0) {
            const dx = dst.left + dst.width / 2 - (s.left + s.width / 2);
            const dy = dst.top + dst.height / 2 - (s.top + s.height / 2);
            const scale = Math.max(0.28, Math.min(0.8, dst.height / s.height));
            setDockTransform({ x: dx, y: dy, scale });
            setMissingTarget(false);
          } else {
            setMissingTarget(true);
          }
        } else {
          setMissingTarget(true);
        }

        setPhase('dock');
      }, 2050);

      // 2.60-2.76s: HANDOFF — reveal header wordmark and dissolve intro
      addTimer(() => {
        onDockStartRef.current();
        setPhase('handoff');
      }, 2600);

      addTimer(() => {
        if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current();
        }
      }, 2760);
    };

    const waitFonts =
      typeof document !== 'undefined' && document.fonts?.ready
        ? Promise.race([
            document.fonts.ready.catch(() => undefined),
            new Promise<void>((resolve) => window.setTimeout(resolve, 800)),
          ])
        : Promise.resolve();

    void waitFonts.then(() => {
      if (!cancelled) {
        startTimeline();
      }
    });

    return () => {
      cancelled = true;
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [prefersReducedMotion, targetId]);

  const isReducedFlow = phase === 'reduced-in' || phase === 'reduced-out';
  const isDocking =
    phase === 'dock' || phase === 'handoff' || phase === 'reduced-out';
  const showHoldFoot = phase === 'hold';
  const isCollapsingOrAfter =
    phase === 'collapse' || phase === 'dock' || phase === 'handoff';
  const isReadyToReveal = phase !== 'waiting-fonts';

  return (
    <div
      role="region"
      aria-label="KriL — Kri li bghiti"
      aria-hidden={isDocking}
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden ${
        isDocking ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
    >
      {/* Calm ink -> navy vertical backdrop that dissolves smoothly on dock */}
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: isDocking ? 0 : 1 }}
        transition={{
          duration: isReducedFlow ? 0.25 : 0.48,
          ease: KRIL_EASE,
        }}
        className="absolute inset-0 kril-intro-backdrop"
      >
        {/* 25% teal radial glow behind the centered lockup */}
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: isReadyToReveal ? 1 : 0 }}
          transition={{ duration: 0.55, ease: KRIL_EASE }}
          className="absolute inset-0 kril-intro-glow"
        />
        {/* 3% film grain SVG noise */}
        <div
          aria-hidden="true"
          className="absolute inset-0 kril-intro-grain"
        />
        {/* 5% faint dotted grid */}
        <div
          aria-hidden="true"
          className="absolute inset-0 kril-intro-dots"
        />
      </motion.div>

      {/* Center Stage -> Header Docked Wordmark */}
      <div className="relative z-10 flex flex-col items-center justify-center px-6">
        {isReducedFlow ? (
          <motion.div
            dir="ltr"
            initial={{ opacity: 0 }}
            animate={{ opacity: phase === 'reduced-out' ? 0 : 1 }}
            transition={{
              duration: phase === 'reduced-out' ? 0.25 : 0.3,
              ease: KRIL_EASE,
            }}
            className="inline-flex items-center justify-center"
          >
            <KrilWordmark tone="on-dark" size="lg" />
          </motion.div>
        ) : (
          <motion.div
            ref={lockupRef}
            dir="ltr"
            aria-hidden="true"
            initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            animate={
              phase === 'dock'
                ? missingTarget
                  ? { opacity: 0, x: 0, y: 0, scale: 0.96 }
                  : {
                      opacity: 1,
                      x: dockTransform.x,
                      y: dockTransform.y,
                      scale: dockTransform.scale,
                    }
                : phase === 'handoff'
                  ? {
                      opacity: 0,
                      x: dockTransform.x,
                      y: dockTransform.y,
                      scale: dockTransform.scale,
                    }
                  : { opacity: 1, x: 0, y: 0, scale: 1 }
            }
            transition={
              phase === 'dock'
                ? {
                    duration: missingTarget ? 0.3 : 0.55,
                    ease: KRIL_EASE,
                  }
                : phase === 'handoff'
                  ? { duration: 0.16, ease: 'easeOut' }
                  : { duration: 0.2 }
            }
            style={{
              transformOrigin: 'center center',
              willChange:
                phase === 'collapse' || phase === 'dock' || phase === 'handoff'
                  ? 'transform, opacity'
                  : 'auto',
            }}
            className="inline-flex items-baseline justify-center whitespace-nowrap select-none text-[clamp(2.5rem,7.2vw,6rem)] leading-none"
          >
            {/* 0.00-0.55s: "Kri" mask reveal (clip-path preserves true typographic baseline) */}
            <span className="inline-block [clip-path:inset(0)]">
              <motion.span
                initial={{ y: 18, opacity: 0, filter: 'blur(6px)' }}
                animate={
                  isReadyToReveal
                    ? { y: 0, opacity: 1, filter: 'blur(0px)' }
                    : { y: 18, opacity: 0, filter: 'blur(6px)' }
                }
                transition={{ duration: 0.55, ease: KRIL_EASE }}
                className="inline-block font-display font-bold tracking-[-0.03em] leading-none text-foam"
              >
                Kri
              </motion.span>
            </span>

            {/* Word gap between "Kri" and "Li" — closes during collapse */}
            <motion.span
              ref={spaceRef}
              initial={false}
              animate={
                isCollapsingOrAfter && collapseMetrics
                  ? { width: 0, opacity: 0 }
                  : {
                      width: collapseMetrics
                        ? collapseMetrics.spaceWidth
                        : '0.24em',
                      opacity: 1,
                    }
              }
              transition={{ duration: 0.6, ease: KRIL_EASE }}
              className="inline-block shrink-0 overflow-hidden"
            >
              &nbsp;
            </motion.span>

            {/* 0.30s: "L" (signature SVG glyph with extended foot & round terminal) */}
            <motion.span
              initial={{ y: 12, opacity: 0, filter: 'blur(4px)' }}
              animate={
                isReadyToReveal
                  ? { y: 0, opacity: 1, filter: 'blur(0px)' }
                  : { y: 12, opacity: 0, filter: 'blur(4px)' }
              }
              transition={{
                duration: 0.28,
                delay: isReadyToReveal ? 0.3 : 0,
                ease: KRIL_EASE,
              }}
              className="inline-flex items-baseline ml-[0.03em]"
            >
              <KrilGlyphL className="text-volt" />
            </motion.span>

            {/* "i bghiti" collapsing tail + L-foot hold underline */}
            <motion.span
              ref={tailRef}
              initial={false}
              animate={
                isCollapsingOrAfter && collapseMetrics
                  ? { width: 0, opacity: 0, filter: 'blur(6px)' }
                  : {
                      width: collapseMetrics
                        ? collapseMetrics.tailWidth
                        : 'auto',
                      opacity: 1,
                      filter: 'blur(0px)',
                    }
              }
              transition={{ duration: 0.6, ease: KRIL_EASE }}
              className={`relative inline-flex items-baseline whitespace-nowrap ${
                isCollapsingOrAfter ? 'overflow-hidden' : 'overflow-visible'
              }`}
            >
              <span className="inline-flex items-baseline pl-[0.04em] pr-[0.14em]">
                {TAIL_TOKENS.map((token, idx) => {
                  if (token.delay === null) {
                    return (
                      <span
                        key={`space-${idx}`}
                        className="inline-block w-[0.22em]"
                      />
                    );
                  }
                  return (
                    <motion.span
                      key={`ch-${idx}`}
                      initial={{ y: 12, opacity: 0, filter: 'blur(4px)' }}
                      animate={
                        isReadyToReveal
                          ? { y: 0, opacity: 1, filter: 'blur(0px)' }
                          : { y: 12, opacity: 0, filter: 'blur(4px)' }
                      }
                      transition={{
                        duration: 0.28,
                        delay: isReadyToReveal ? token.delay : 0,
                        ease: KRIL_EASE,
                      }}
                      className="font-display font-medium inline-block text-[1em] leading-none tracking-[-0.03em] text-foam/65"
                    >
                      {token.char}
                    </motion.span>
                  );
                })}
              </span>

              {/* 0.90-1.45s HOLD: L's foot draws under "i bghiti" (scaleX 0->1) + pulsing volt terminal dot */}
              <motion.span
                aria-hidden="true"
                initial={{ scaleX: 0, opacity: 0 }}
                animate={
                  showHoldFoot
                    ? { scaleX: 1, opacity: 1 }
                    : { scaleX: 0, opacity: 0 }
                }
                transition={{
                  duration: showHoldFoot ? 0.38 : 0.24,
                  ease: KRIL_EASE,
                }}
                style={{ transformOrigin: 'left center' }}
                className="pointer-events-none absolute -bottom-[0.09em] left-0 right-[0.14em] h-[0.055em] rounded-full bg-mint/75"
              />
              <motion.span
                aria-hidden="true"
                initial={{ scale: 0, opacity: 0 }}
                animate={
                  showHoldFoot
                    ? { scale: [0, 1.55, 1], opacity: [0, 1, 1] }
                    : { scale: 0, opacity: 0 }
                }
                transition={{
                  duration: showHoldFoot ? 0.34 : 0.16,
                  delay: showHoldFoot ? 0.18 : 0,
                  ease: KRIL_EASE,
                }}
                className="pointer-events-none absolute -bottom-[0.115em] right-0 h-[0.105em] w-[0.105em] rounded-full bg-volt"
              />
            </motion.span>
          </motion.div>
        )}

        {/* Tagline under the lockup: JetBrains Mono 11-12px uppercase tracking 0.12em, mint at 70% */}
        {!isReducedFlow && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{
              opacity: isDocking ? 0 : isReadyToReveal ? 1 : 0,
              y: isDocking ? -8 : isReadyToReveal ? 0 : 6,
            }}
            transition={{
              duration: isDocking ? 0.22 : 0.4,
              delay: isDocking ? 0 : 0.45,
              ease: KRIL_EASE,
            }}
            className="mt-5 flex flex-wrap items-center justify-center gap-2.5 font-mono text-[11px] sm:text-[12px] uppercase tracking-[0.12em] text-mint/70"
          >
            <span>{t.hero.tagline}</span>
            <span aria-hidden="true" className="text-mint/35">
              ·
            </span>
            <span dir="rtl">{t.hero.arabicTagline}</span>
          </motion.div>
        )}
      </div>

      {/* Skip control (Escape & button jump straight to end) */}
      {!isDocking && (
        <motion.button
          type="button"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15, duration: 0.2 }}
          onClick={finishImmediately}
          aria-label={t.intro.skipAria}
          className="kril-btn fixed bottom-6 end-6 z-20 px-4 py-2 min-h-[40px] rounded-[14px] border border-foam/20 bg-navy/60 hover:bg-volt text-xs font-bold text-foam hover:text-navy backdrop-blur-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt"
        >
          {t.intro.skipBtn}
        </motion.button>
      )}
    </div>
  );
}
