import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';

export interface SceneTelemetry {
  scrollTarget: number;
  scrollDamped: number;
  pointerX: number;
  pointerY: number;
  isDarkTarget: number;
  isCoarsePointer: boolean;
  isMobile: boolean;
  prefersReducedMotion: boolean;
  sceneOpacity: number;
}

export interface UseScrollProgressResult {
  telemetryRef: MutableRefObject<SceneTelemetry>;
  isMobile: boolean;
  isLowEnd: boolean;
  isDark: boolean;
  prefersReducedMotion: boolean;
  isTabHidden: boolean;
  isFooterPaused: boolean;
  setFooterPaused: (paused: boolean) => void;
}

function readNormalizedScroll(): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 0;
  const maxScroll = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight
  );
  if (maxScroll <= 0) return 0;
  return Math.min(1, Math.max(0, window.scrollY / maxScroll));
}

function detectLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency;
  return typeof cores === 'number' && cores > 0 && cores <= 4;
}

export function useScrollProgress(): UseScrollProgressResult {
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [isLowEnd] = useState<boolean>(() => detectLowEndDevice());
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : true
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [isTabHidden, setIsTabHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [isFooterPaused, setIsFooterPausedState] = useState<boolean>(false);

  const footerPausedRef = useRef<boolean>(false);

  const setFooterPaused = useCallback((paused: boolean) => {
    if (footerPausedRef.current === paused) return;
    footerPausedRef.current = paused;
    setIsFooterPausedState(paused);
  }, []);

  const initialScroll = readNormalizedScroll();
  const initialDark =
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark')
      ? 1
      : 0;
  const initialCoarse =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false;

  const telemetryRef = useRef<SceneTelemetry>({
    scrollTarget: initialScroll,
    scrollDamped: initialScroll,
    pointerX: 0,
    pointerY: 0,
    isDarkTarget: initialDark,
    isCoarsePointer: initialCoarse,
    isMobile,
    prefersReducedMotion,
    sceneOpacity: initialScroll >= 0.93 ? 0 : 1,
  });

  useEffect(() => {
    const syncScroll = () => {
      const next = readNormalizedScroll();
      telemetryRef.current.scrollTarget = next;
      // Wake the frameloop immediately when scrolling back up from footer
      if (footerPausedRef.current && next < 0.91) {
        footerPausedRef.current = false;
        setIsFooterPausedState(false);
      }
    };

    const syncViewport = () => {
      const mobile = window.innerWidth < 768;
      telemetryRef.current.isMobile = mobile;
      setIsMobile((prev) => (prev === mobile ? prev : mobile));
      syncScroll();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (
        telemetryRef.current.isCoarsePointer ||
        e.pointerType === 'touch' ||
        telemetryRef.current.prefersReducedMotion
      ) {
        return;
      }
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      telemetryRef.current.pointerX = (e.clientX / w - 0.5) * 2;
      telemetryRef.current.pointerY = (0.5 - e.clientY / h) * 2;
    };

    const onVisibilityChange = () => {
      setIsTabHidden(document.hidden);
    };

    const motionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const coarseQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)')
        : null;

    const onMotionChange = (e: MediaQueryListEvent) => {
      telemetryRef.current.prefersReducedMotion = e.matches;
      setPrefersReducedMotion(e.matches);
    };

    const onCoarseChange = (e: MediaQueryListEvent) => {
      telemetryRef.current.isCoarsePointer = e.matches;
      if (e.matches) {
        telemetryRef.current.pointerX = 0;
        telemetryRef.current.pointerY = 0;
      }
    };

    const classObserver = new MutationObserver(() => {
      const nextDark = document.documentElement.classList.contains('dark');
      telemetryRef.current.isDarkTarget = nextDark ? 1 : 0;
      setIsDark(nextDark);
    });

    classObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    window.addEventListener('scroll', syncScroll, { passive: true });
    window.addEventListener('resize', syncViewport, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery?.addEventListener('change', onMotionChange);
    coarseQuery?.addEventListener('change', onCoarseChange);

    return () => {
      classObserver.disconnect();
      window.removeEventListener('scroll', syncScroll);
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery?.removeEventListener('change', onMotionChange);
      coarseQuery?.removeEventListener('change', onCoarseChange);
    };
  }, []);

  return {
    telemetryRef,
    isMobile,
    isLowEnd,
    isDark,
    prefersReducedMotion,
    isTabHidden,
    isFooterPaused,
    setFooterPaused,
  };
}
