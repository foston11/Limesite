import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { gsap, scrollToPx } from '../lib/scroll';
import { SECTIONS, SECTION_START } from '../lib/layout';

/** Scroll offsets (vh) where each chapter's composition is fully resolved. */
const ANCHOR: Record<string, number> = { lime: 0, discover: 175, inside: 520, world: 830, finale: 1300 };

/** Minimal chrome: wordmark, and a five-step chapter index that doubles as navigation. */
export default function Nav({ show }: { show: boolean }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    let last = -1;
    const tick = () => {
      const vh = window.innerHeight / 100;
      const y = window.scrollY / vh + 50;
      let i = 0;
      SECTIONS.forEach((s, k) => {
        if (y >= SECTION_START[s.id]) i = k;
      });
      if (i !== last) {
        last = i;
        setActive(i);
      }
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  const go = (id: string) => scrollToPx((ANCHOR[id] * window.innerHeight) / 100);

  return (
    <motion.nav
      className="nav"
      aria-label="Chapters"
      initial={{ opacity: 0, y: -12 }}
      animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: -12 }}
      transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1], delay: show ? 1.2 : 0 }}
    >
      <button className="brand" onClick={() => go('lime')} aria-label="Limeverse — back to start">
        <svg viewBox="0 0 20 20" aria-hidden>
          <circle cx="10" cy="10" r="8.6" />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return <line key={i} x1="10" y1="10" x2={10 + Math.cos(a) * 6.6} y2={10 + Math.sin(a) * 6.6} />;
          })}
        </svg>
        LIMEVERSE
      </button>
      <ol className="chapters">
        {SECTIONS.map((s, i) => (
          <li key={s.id}>
            <motion.button
              className="chapter"
              aria-current={i === active ? 'step' : undefined}
              onClick={() => go(s.id)}
              whileHover="hover"
              initial="rest"
              animate="rest"
            >
              <span className="ch-n">0{i + 1}</span>
              <motion.span
                className="ch-label"
                variants={{ rest: { opacity: 0, x: 6 }, hover: { opacity: 1, x: 0 } }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              >
                {s.label}
              </motion.span>
              <motion.i
                className="ch-bar"
                animate={{ scaleX: i === active ? 1 : 0.28 }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              />
            </motion.button>
          </li>
        ))}
      </ol>
    </motion.nav>
  );
}
