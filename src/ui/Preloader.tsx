import { useEffect, useRef } from 'react';
import { motion, animate, useMotionValue, useTransform, type MotionValue } from 'motion/react';

const SEGMENTS = 10;
const TAU = Math.PI * 2;

const pt = (r: number, a: number) => `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;

/** One lime segment: a rounded wedge from the core to just inside the pith ring. */
function wedge(i: number) {
  const a = (i / SEGMENTS) * TAU - Math.PI / 2;
  const half = TAU / SEGMENTS / 2;
  const gap = 0.045;
  const r1 = 30;
  const r2 = 214;
  const d1 = half * 0.2;
  const d2 = half - gap;
  return `M${pt(r1, a - d1)} L${pt(r2, a - d2)} A${r2} ${r2} 0 0 1 ${pt(r2, a + d2)} L${pt(r1, a + d1)} Z`;
}

/**
 * Holds the stage while the scans stream in. A lime cross-section builds itself:
 * rind, pith ring, then each segment fills with juice. On completion it blooms
 * and dissolves into the scene.
 */
export default function Preloader({ target, onDone }: { target: number; onDone: () => void }) {
  const v = useMotionValue(0);
  const rind = useTransform(v, [0, 55], [0, 1], { clamp: true });
  const pith = useTransform(v, [8, 70], [0, 1], { clamp: true });
  const glow = useTransform(v, [0, 100], [0.12, 0.55]);
  const fired = useRef(false);

  useEffect(() => {
    const ctl = animate(v, target, {
      duration: target >= 100 ? 1.2 : 2.2,
      ease: [0.25, 0.8, 0.3, 1],
      onComplete: () => {
        if (target >= 100 && !fired.current) {
          fired.current = true;
          setTimeout(onDone, 450);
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
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.5, ease: [0.4, 0, 0.2, 1] }}
    >
      <motion.svg
        className="loader-rings"
        viewBox="-300 -300 600 600"
        aria-hidden
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0.0, scale: 1.55 }}
        transition={{ duration: 1.5, ease: [0.22, 0.8, 0.3, 1] }}
      >
        <defs>
          <radialGradient id="ld-glow">
            <stop offset="0" stopColor="#b6f04a" stopOpacity="0.5" />
            <stop offset="0.6" stopColor="#5fa51c" stopOpacity="0.14" />
            <stop offset="1" stopColor="#5fa51c" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="ld-flesh" cx="0" cy="0" r="214" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#f4f9c4" />
            <stop offset="0.55" stopColor="#c9e66a" />
            <stop offset="1" stopColor="#8ec23a" />
          </radialGradient>
          <linearGradient id="ld-rind" x1="0" y1="-1" x2="0" y2="1">
            <stop offset="0" stopColor="#a6dc4a" />
            <stop offset="1" stopColor="#3f8a1c" />
          </linearGradient>
        </defs>

        <motion.circle r={300} fill="url(#ld-glow)" style={{ opacity: glow }} />

        <motion.g animate={{ rotate: 360 }} transition={{ duration: 160, repeat: Infinity, ease: 'linear' }}>
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <Segment key={i} i={i} v={v} />
          ))}
          <circle r={236} className="ld-pith-track" />
          <motion.circle r={236} className="ld-pith" style={{ pathLength: pith }} transform="rotate(-90)" />
          <circle r={256} className="ld-rind-track" />
          <motion.circle r={256} className="ld-rind" style={{ pathLength: rind }} transform="rotate(-90)" />
        </motion.g>
      </motion.svg>
    </motion.div>
  );
}

/** A segment fades its juice in as loading reaches its turn, then catches the light. */
function Segment({ i, v }: { i: number; v: MotionValue<number> }) {
  const start = 12 + (i / SEGMENTS) * 66;
  const fill = useTransform(v, [start, start + 22], [0, 1], { clamp: true });
  const draw = useTransform(v, [start - 6, start + 10], [0, 1], { clamp: true });
  const scale = useTransform(fill, [0, 1], [0.86, 1]);
  const d = wedge(i);
  return (
    <motion.g style={{ scale }}>
      <motion.path d={d} fill="url(#ld-flesh)" style={{ opacity: fill }} fillOpacity={0.88} />
      <motion.path d={d} className="ld-wall" style={{ pathLength: draw }} />
    </motion.g>
  );
}
