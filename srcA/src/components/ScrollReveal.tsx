import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';

export type ScrollRevealVariant = 'up' | 'scale' | 'left' | 'right';

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  variant?: ScrollRevealVariant;
  delayMs?: number;
  depth3d?: boolean;
}

const VARIANT_CLASS: Record<ScrollRevealVariant, string> = {
  up: 'kril-reveal-up',
  scale: 'kril-reveal-scale',
  left: 'kril-reveal-left',
  right: 'kril-reveal-right',
};

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function ScrollReveal({
  children,
  className = '',
  variant = 'up',
  delayMs = 0,
  depth3d = false,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => prefersReducedMotion());
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'center center'],
  });
  const rotateX = useTransform(scrollYProgress, [0, 1], [5.5, 0]);
  const z = useTransform(scrollYProgress, [0, 1], [-20, 0]);

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;

    const checkPosition = () => {
      const rect = node.getBoundingClientRect();
      // Reveal if inside viewport OR already scrolled past above the fold
      if (rect.top <= window.innerHeight * 0.96) {
        setVisible(true);
        return true;
      }
      return false;
    };

    if (checkPosition()) return;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (
            entry.isIntersecting ||
            entry.boundingClientRect.top <= window.innerHeight * 0.96
          ) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      {
        threshold: 0.04,
        rootMargin: '0px 0px -24px 0px',
      }
    );

    observer.observe(node);

    const onScrollOrResize = () => {
      if (checkPosition()) {
        observer.disconnect();
      }
    };

    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [visible]);

  const use3dDepth = depth3d && !shouldReduceMotion;

  return (
    <div
      ref={ref}
      style={{
        ...(!visible && delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : {}),
        ...(use3dDepth ? { perspective: 1200 } : {}),
      }}
      className={`kril-reveal ${VARIANT_CLASS[variant]} ${
        visible ? 'kril-reveal-visible' : ''
      } ${className}`}
    >
      {use3dDepth ? (
        <motion.div
          style={{ rotateX, z, transformStyle: 'preserve-3d' }}
          className="h-full"
        >
          {children}
        </motion.div>
      ) : (
        children
      )}
    </div>
  );
}
