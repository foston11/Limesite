import { motion } from 'motion/react';
import { SECTIONS, type SectionId } from '../lib/layout';

const LINKS = SECTIONS.filter((s) => s.id !== 'hero');

function RollLabel({ text }: { text: string }) {
  // two stacked copies; hover rolls the second into place
  return (
    <span className="roll" aria-hidden>
      <motion.span style={{ display: 'block' }} variants={{ rest: { y: 0 }, hover: { y: '-100%' } }} transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}>
        {text}
      </motion.span>
      <motion.span
        style={{ display: 'block', position: 'absolute', top: '100%', left: 0 }}
        variants={{ rest: { y: 0 }, hover: { y: '-100%' } }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      >
        {text}
      </motion.span>
    </span>
  );
}

export default function Nav({ active, onGo, visible }: { active: SectionId; onGo: (id: SectionId) => void; visible: boolean }) {
  const idx = SECTIONS.findIndex((s) => s.id === active);
  return (
    <motion.nav
      className="nav"
      initial={{ opacity: 0, y: -12 }}
      animate={visible ? { opacity: 1, y: 0 } : { opacity: 0, y: -12 }}
      transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: visible ? 0.9 : 0 }}
      aria-label="Primary"
    >
      <motion.button className="brand" onClick={() => onGo('hero')} whileTap={{ scale: 0.97 }} aria-label="Chrome — back to start">
        CHROME
      </motion.button>
      <ul className="nav-links label">
        {LINKS.map((s) => {
          const on = s.id === active;
          return (
            <li key={s.id}>
              <motion.button className="nav-link" aria-current={on} initial="rest" animate="rest" whileHover="hover" whileFocus="hover" onClick={() => onGo(s.id)} aria-label={s.label}>
                {on && <motion.span layoutId="nav-dot" className="dot" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                <RollLabel text={s.label} />
              </motion.button>
            </li>
          );
        })}
      </ul>
      <div className="nav-index label" aria-hidden>
        <span style={{ color: 'var(--ink)' }}>0{idx + 1}</span>
        <span>/ 0{SECTIONS.length}</span>
      </div>
    </motion.nav>
  );
}
