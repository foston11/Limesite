import { useEffect, useRef } from 'react';
import { motion, animate, useMotionValue, useTransform, type MotionValue } from 'motion/react';

const SOFT = [0.65, 0, 0.35, 1] as const;
const SEGMENTS = 10;

/**
 * Holds the stage while fonts load and shaders compile.
 * A citrus cross-section draws itself as the scans stream in.
 */
export default function Preloader({ target, onDone }: { target: number; onDone: () => void }) {
  const v = useMotionValue(0);
  const peel = useTransform(v, (x) => x / 100);
  const pith = useTransform(v, (x) => Math.max(0, x - 10) / 90);
  const fired = useRef(false);

  useEffect(() => {
    const ctl = animate(v, target, {
      duration: target >= 100 ? 1.4 : 1.8,
      ease: [0.33, 1, 0.68, 1],
      onComplete: () => {
        if (target >= 100 && !fired.current) {
          fired.current = true;
          setTimeout(onDone, 350);
        }
      },
    });
    return () => ctl.stop();
  }, [target, v, onDone]);

  return (
    <motion.div
      className="loader"
      role="status"
      aria-label="Loading"
      initial={{ clipPath: 'inset(0 0 0% 0)' }}
      exit={{ clipPath: 'inset(0 0 100% 0)' }}
      transition={{ duration: 2, ease: SOFT }}
    >
      <motion.svg
        className="loader-rings"
        viewBox="-300 -300 600 600"
        aria-hidden
        initial={{ opacity: 0, scale: 0.86, rotate: -12 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        exit={{ opacity: 0, scale: 1.8, rotate: 18 }}
        transition={{ duration: 2.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.g animate={{ rotate: 360 }} transition={{ duration: 140, repeat: Infinity, ease: 'linear' }}>
          <circle r={280} className="ring-track" />
          <motion.circle r={280} className="ring-draw" style={{ pathLength: peel }} transform="rotate(-90)" />
          <circle r={252} className="ring-track" />
          <motion.circle r={252} className="ring-draw dim" style={{ pathLength: pith }} transform="rotate(-90)" />
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <Spoke key={i} i={i} v={v} />
          ))}
        </motion.g>
      </motion.svg>

    </motion.div>
  );
}

/** One citrus segment wall: draws from the core outward as loading passes its turn. */
function Spoke({ i, v }: { i: number; v: MotionValue<number> }) {
  const a = (i / SEGMENTS) * Math.PI * 2 - Math.PI / 2;
  const start = (i / SEGMENTS) * 80;
  const p = useTransform(v, (x) => Math.min(1, Math.max(0, (x - start) / 20)));
  return (
    <motion.line
      x1={Math.cos(a) * 18}
      y1={Math.sin(a) * 18}
      x2={Math.cos(a) * 240}
      y2={Math.sin(a) * 240}
      className="ring-draw spoke"
      style={{ pathLength: p }}
    />
  );
}
