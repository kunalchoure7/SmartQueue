import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, type HTMLMotionProps } from 'motion/react';
import { useApp } from '../context/AppContext.tsx';

export const MOTION_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Connects SmartQueue's in-app Accessibility `reducedMotion` toggle into Framer Motion.
 * Keeping default `never` ensures animations reliably run across devices (even when Windows
 * battery-saver toggles OS reduced-motion), while honoring explicit in-app Accessibility mode.
 */
export const MotionPreferencesBridge: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { accessibility } = useApp();
  return (
    <MotionConfig
      reducedMotion={accessibility.reducedMotion ? 'always' : 'never'}
      transition={{ ease: MOTION_EASE }}
    >
      {children}
    </MotionConfig>
  );
};

/**
 * Visibly noticeable scroll-triggered reveal using Intersection Observer via `whileInView`.
 * Uses `once: true` and `amount: 0.08` so tall or short sections reliably animate on mobile & desktop.
 */
export const ScrollReveal: React.FC<{
  children: React.ReactNode;
  className?: string;
  direction?: 'up' | 'down' | 'left' | 'right' | 'scale' | 'none';
  delay?: number;
  duration?: number;
  distance?: number;
}> = ({
  children,
  className = '',
  direction = 'up',
  delay = 0,
  duration = 0.56,
  distance = 32,
}) => {
  const initialOffset =
    direction === 'up'
      ? { y: distance, x: 0, scale: 1 }
      : direction === 'down'
        ? { y: -distance, x: 0, scale: 1 }
        : direction === 'left'
          ? { x: distance, y: 0, scale: 1 }
          : direction === 'right'
            ? { x: -distance, y: 0, scale: 1 }
            : direction === 'scale'
              ? { x: 0, y: 18, scale: 0.94 }
              : { x: 0, y: 0, scale: 1 };

  return (
    <motion.div
      initial={{ opacity: 0, ...initialOffset }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration, delay, ease: MOTION_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/**
 * Staggered container for grids of feature cards, stats, or dashboard previews so items appear one after another.
 */
export const StaggerGroup: React.FC<{
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  delayChildren?: number;
}> = ({ children, className = '', stagger = 0.09, delayChildren = 0.05 }) => (
  <motion.div
    initial="hidden"
    whileInView="visible"
    viewport={{ once: true, amount: 0.08 }}
    variants={{
      hidden: {},
      visible: {
        transition: {
          staggerChildren: stagger,
          delayChildren,
        },
      },
    }}
    className={className}
  >
    {children}
  </motion.div>
);

export const StaggerItem: React.FC<
  {
    children: React.ReactNode;
    className?: string;
  } & Omit<HTMLMotionProps<'div'>, 'children' | 'className'>
> = ({ children, className = '', ...rest }) => (
  <motion.div
    variants={{
      hidden: { opacity: 0, y: 28, scale: 0.96 },
      visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: { duration: 0.48, ease: MOTION_EASE },
      },
    }}
    className={className}
    {...rest}
  >
    {children}
  </motion.div>
);

/**
 * Smoothly counts a statistic from 0 to `value` via requestAnimationFrame when it enters the viewport.
 */
export const CountUpStat: React.FC<{
  value: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  className?: string;
}> = ({ value, prefix = '', suffix = '', durationMs = 1100, className = '' }) => {
  const { accessibility } = useApp();
  const ref = useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = useState<number>(accessibility.reducedMotion ? value : 0);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (accessibility.reducedMotion) {
      setDisplay(value);
      return;
    }

    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    const runAnimation = () => {
      const startTime = performance.now();
      const startVal = hasAnimatedRef.current ? display : 0;
      hasAnimatedRef.current = true;

      const tick = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        // Smooth easeOutExpo
        const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
        const current = Math.round(startVal + (value - startVal) * eased);
        setDisplay(current);
        if (progress < 1) {
          rafId = window.requestAnimationFrame(tick);
        }
      };
      rafId = window.requestAnimationFrame(tick);
    };

    if (hasAnimatedRef.current) {
      runAnimation();
      return () => window.cancelAnimationFrame(rafId);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          runAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, [value, durationMs, accessibility.reducedMotion]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
};

/**
 * Smoothly transitions live numeric/status readouts (e.g. token number, wait minutes,
 * queue position) whenever genuine backend/WebSocket data changes.
 */
export const AnimatedMetricValue: React.FC<{
  value: string | number;
  className?: string;
}> = ({ value, className = '' }) => (
  <AnimatePresence mode="wait" initial={false}>
    <motion.span
      key={String(value)}
      initial={{ opacity: 0, y: 8, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.94 }}
      transition={{ duration: 0.24, ease: MOTION_EASE }}
      className={`inline-block ${className}`}
    >
      {value}
    </motion.span>
  </AnimatePresence>
);

/**
 * Crisp appearance wrapper for generated QR code passes with an animated cyan verification sweep.
 */
export const QrRevealCard: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.9, y: 12 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    transition={{ duration: 0.4, ease: MOTION_EASE }}
    className={`relative overflow-hidden ${className}`}
  >
    {children}
    <motion.div
      aria-hidden="true"
      initial={{ y: '-110%', opacity: 0.85 }}
      animate={{ y: '140%', opacity: 0 }}
      transition={{ duration: 1.0, delay: 0.15, ease: MOTION_EASE }}
      className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-transparent via-[#00D9FF]/45 to-transparent"
    />
  </motion.div>
);
