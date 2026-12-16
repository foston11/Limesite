import { motion } from 'motion/react';
import { SECTIONS, type SectionId } from '../lib/layout';

const LINKS = SECTIONS.filter((s) => s.id !== 'hero');
const SOFT = [0.22, 1, 0.36, 1] as const;

export default function Nav({ active, onGo, visible }: { active: SectionId; onGo: (id: SectionId) => void; visible: boolean }) {
  return (
    <motion.nav
      className="nav"
      initial={{ opacity: 0 }}
      animate={{ opacity: visible ? 1 : 0 }}
      transition={{ duration: 2, ease: SOFT, delay: visible ? 1.6 : 0 }}
      aria-label="Primary"
    >
      <button className="brand" onClick={() => onGo('hero')} aria-label="Chrome — back to start">
        CHROME
      </button>
      <ul className="nav-links label">
        {LINKS.map((s) => {
          const on = s.id === active;
          return (
            <li key={s.id}>
              <button className="nav-link" aria-current={on} onClick={() => onGo(s.id)}>
                {on && <motion.span layoutId="nav-dot" className="dot" transition={{ duration: 0.9, ease: SOFT }} />}
                {s.label}
              </button>
            </li>
          );
        })}
      </ul>
    </motion.nav>
  );
}
