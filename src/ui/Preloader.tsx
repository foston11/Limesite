import { useEffect, useRef } from 'react';
import { motion, animate, useMotionValue, useTransform, type MotionValue } from 'motion/react';

const SOFT = [0.65, 0, 0.35, 1] as const;
const SEGMENTS = 10;

/**
 * Holds the stage while fonts load and shaders compile.
 * A citrus cross-section draws itself and the wordmark fills as the scans stream in.
 */
export default function Preloader({ target, onDone }: { target: number; onDone: () => void }) {
  const v = useMotionValue(0);
  const label = useTransform(v, (x) => String(Math.round(x)).padStart(3, '0'));
  const fill = useTransform(v, (x) => `inset(0 ${100 - x}% 0 0)`);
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

      <motion.div className="loader-inner" exit={{ opacity: 0, scale: 1.12, filter: 'blur(14px)' }} transition={{ duration: 1.3, ease: SOFT }}>
        <motion.div
          className="ld-word"
          initial={{ opacity: 0, letterSpacing: '0.55em', filter: 'blur(14px)' }}
          animate={{ opacity: 1, letterSpacing: '0.05em', filter: 'blur(0px)' }}
          transition={{ duration: 2.8, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        >
          <span className="ld-dim" aria-hidden>
            LIMEVERSE
          </span>
          <motion.span className="ld-lit" style={{ clipPath: fill }}>
            LIMEVERSE
          </motion.span>
        </motion.div>
        <motion.span className="loader-count">{label}</motion.span>
      </motion.div>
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
