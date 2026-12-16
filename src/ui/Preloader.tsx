import { useEffect, useRef } from 'react';
import { motion, animate, useMotionValue, useTransform } from 'motion/react';

/**
 * Holds the stage while fonts load and shaders compile.
 * `target` climbs as resources arrive; the counter eases toward it.
 */
export default function Preloader({ target, onDone }: { target: number; onDone: () => void }) {
  const v = useMotionValue(0);
  const width = useTransform(v, (x) => `${x}%`);
  const label = useTransform(v, (x) => String(Math.round(x)).padStart(3, '0'));
  const fired = useRef(false);

  useEffect(() => {
    const ctl = animate(v, target, {
      duration: target >= 100 ? 0.9 : 2.4,
      ease: [0.33, 1, 0.68, 1],
      onComplete: () => {
        if (target >= 100 && !fired.current) {
          fired.current = true;
          onDone();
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
      exit={{ clipPath: 'inset(0 0 100% 0)' }}
      initial={{ clipPath: 'inset(0 0 0% 0)' }}
      transition={{ duration: 1.25, ease: [0.76, 0, 0.24, 1] }}
    >
      <motion.div className="loader-inner" exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}>
        <span className="loader-mark">CHROME</span>
        <span className="loader-bar">
          <motion.i style={{ width, transformOrigin: 'left' }} />
        </span>
        <motion.span className="loader-count">{label}</motion.span>
      </motion.div>
    </motion.div>
  );
}
