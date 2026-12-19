import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';

/**
 * Top 2px volt scroll progress hairline fixed across the entire viewport.
 */
export function GlobalScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 34,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2px] bg-transparent"
    >
      <motion.div
        className="h-full w-full origin-start bg-[#dbff00]"
        style={{ scaleX }}
      />
    </div>
  );
}

/**
 * Desktop-only custom cursor ring. Automatically disabled on touch/coarse
 * pointers and when `prefers-reduced-motion` is enabled.
 */
export function CustomCursorRing() {
  const shouldReduceMotion = useReducedMotion();
  const ringRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (shouldReduceMotion || typeof window === 'undefined' || !window.matchMedia) {
      setEnabled(false);
      return;
    }

    const mq = window.matchMedia('(pointer: fine) and (hover: hover)');
    const sync = () => setEnabled(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [shouldReduceMotion]);

  useEffect(() => {
    if (!enabled) return;

    let rafId = 0;
    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let isInteractive = false;
    let isVisible = false;

    const onMove = (e: globalThis.MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      isVisible = true;
      const el = e.target as HTMLElement | null;
      isInteractive = Boolean(
        el?.closest('a, button, input, select, textarea, [role="button"]')
      );
    };

    const onLeave = () => {
      isVisible = false;
    };

    const render = () => {
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;

      const node = ringRef.current;
      if (node) {
        node.style.opacity = isVisible ? '1' : '0';
        const scale = isInteractive ? 1.45 : 1;
        node.style.transform = `translate3d(${currentX - 16}px, ${currentY - 16}px, 0) scale(${scale})`;
        node.style.borderColor = isInteractive
          ? 'rgba(219, 255, 0, 0.9)'
          : 'rgba(51, 194, 173, 0.55)';
      }

      rafId = window.requestAnimationFrame(render);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      className="pointer-events-none fixed start-0 top-0 z-[80] h-8 w-8 rounded-full border-[1.5px] opacity-0 transition-[border-color,opacity] duration-200 will-change-transform"
      style={{
        boxShadow: '0 0 18px rgba(20, 144, 127, 0.2)',
      }}
    />
  );
}

interface MagneticWrapperProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

/**
 * Subtle magnetic hover offset for primary CTA buttons on fine-pointer desktops.
 */
export function MagneticWrap({
  children,
  className = '',
  strength = 0.22,
}: MagneticWrapperProps) {
  const shouldReduceMotion = useReducedMotion();
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      !window.matchMedia('(pointer: fine)').matches
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    setOffset({
      x: Math.max(-8, Math.min(8, dx)),
      y: Math.max(-6, Math.min(6, dy)),
    });
  };

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={{ x: offset.x, y: offset.y }}
      transition={{ type: 'spring', stiffness: 320, damping: 24, mass: 0.4 }}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function GlobalEnhancements() {
  return (
    <>
      <GlobalScrollProgress />
      <CustomCursorRing />
    </>
  );
}
