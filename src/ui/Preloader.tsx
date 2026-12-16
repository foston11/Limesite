import { useEffect, useRef } from 'react';
import { motion, animate, useMotionValue, useTransform } from 'motion/react';

const SOFT = [0.65, 0, 0.35, 1] as const;
const RINGS = [150, 215, 285];

/**
 * Holds the stage while fonts load and shaders compile.
 * Rings draw themselves and the wordmark fills with light as `target` climbs.
 */
export default function Preloader({ target, onDone }: { target: number; onDone: () => void }) {
  const v = useMotionValue(0);
  const label = useTransform(v, (x) => String(Math.round(x)).padStart(3, '0'));
  const fill = useTransform(v, (x) => `inset(0 ${100 - x}% 0 0)`);
  const r0 = useTransform(v, (x) => x / 100);
  const r1 = useTransform(v, (x) => Math.max(0, x - 8) / 92);
  const r2 = useTransform(v, (x) => Math.max(0, x - 18) / 82);
  const ringP = [r0, r1, r2];
  const fired = useRef(false);

  useEffect(() => {
    const ctl = animate(v, target, {
      duration: target >= 100 ? 1.6 : 3.4,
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
        initial={{ opacity: 0, scale: 0.82 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.7 }}
        transition={{ duration: 2.4, ease: [0.22, 1, 0.36, 1] }}
      >
        {RINGS.map((r, i) => (
          <motion.g key={r} animate={{ rotate: i % 2 ? -360 : 360 }} transition={{ duration: 60 + i * 25, repeat: Infinity, ease: 'linear' }}>
            <circle r={r} className="ring-track" />
            <motion.circle r={r} className="ring-draw" style={{ pathLength: ringP[i] }} transform="rotate(-90)" />
          </motion.g>
        ))}
      </motion.svg>

      <motion.div className="loader-inner" exit={{ opacity: 0, scale: 1.12, filter: 'blur(14px)' }} transition={{ duration: 1.3, ease: SOFT }}>
        <motion.div
          className="ld-word"
          initial={{ opacity: 0, letterSpacing: '0.55em', filter: 'blur(14px)' }}
          animate={{ opacity: 1, letterSpacing: '0.05em', filter: 'blur(0px)' }}
          transition={{ duration: 2.8, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        >
          <span className="ld-dim" aria-hidden>
            CHROME
          </span>
          <motion.span className="ld-lit" style={{ clipPath: fill }}>
            CHROME
          </motion.span>
        </motion.div>
        <motion.span className="loader-count">{label}</motion.span>
      </motion.div>
    </motion.div>
  );
}
