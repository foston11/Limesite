import { motion } from 'motion/react';

/**
 * The fixed typographic layer. Every block starts hidden (.blk) and is
 * revealed and retired by the master scroll timeline (lib/choreography.ts).
 */

export function HeroBack() {
  return (
    <h1 className="hero-title blk" data-hero-title aria-label="Chrome">
      CHROME
    </h1>
  );
}

export function HeroCopy({ onScrollCue }: { onScrollCue: () => void }) {
  return (
    <div className="scene" aria-label="Introduction">
      <p className="hero-meta tl label" data-hero-meta>
        An experiment in
        <br />
        liquid light
      </p>
      <p className="hero-meta tr label" data-hero-meta>
        Five movements
        <br />
        MMXXVI
      </p>
      <p className="hero-meta bl body" data-hero-meta>
        A study of reflective matter: a surface with no colour of its own, only what it borrows.
      </p>
      <button className="hero-meta br label scroll-cue" data-hero-meta onClick={onScrollCue} style={{ pointerEvents: 'auto' }}>
        <span>Scroll</span>
        <span className="track-line" aria-hidden>
          <motion.i
            animate={{ y: ['-110%', '260%'] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: [0.65, 0, 0.35, 1], repeatDelay: 0.3 }}
          />
        </span>
      </button>
    </div>
  );
}

export function MaterialCopy() {
  return (
    <div className="scene" aria-label="The Material">
      <div className="m-copy">
        <p className="label blk" data-m-label>
          02 — The Material
        </p>
        <h2 className="serif blk" data-m-h1>
          Matter that
        </h2>
        <h2 className="serif blk" data-m-h2>
          remembers <em>light.</em>
        </h2>
        <div className="rule blk" data-m-rule />
        <p className="body blk" data-m-body>
          Chrome holds nothing of its own. Every tone on its skin is borrowed from the room, the horizon, the hand
          that reaches for it. Here the mirror never settles.
        </p>
      </div>
      <div className="m-specs label">
        <div className="m-spec blk" data-m-spec>
          <span>Reflectance</span>
          <span>0.92</span>
        </div>
        <div className="m-spec blk" data-m-spec>
          <span>Viscosity</span>
          <span>Undefined</span>
        </div>
        <div className="m-spec blk" data-m-spec>
          <span>Form</span>
          <span>Temporary</span>
        </div>
      </div>
    </div>
  );
}

const PHASES = [
  { t: 'I. Cohesion', b: 'One body, holding its breath. Surface tension is the only rule.' },
  { t: 'II. Dispersal', b: 'The mass lets go. Each fragment keeps the memory of the whole.' },
  { t: 'III. Orbit', b: 'Fragments find each other again and agree on a circle.' },
];

export function LiquidCopy() {
  return (
    <div className="scene" aria-label="Liquid Motion">
      <div className="l-copy">
        <p className="label blk" data-l-label>
          03 — Liquid Motion
        </p>
        <h2 className="serif blk" data-l-h1>
          Flow is a form
        </h2>
        <h2 className="serif blk" data-l-h2>
          of <em>thinking.</em>
        </h2>
      </div>
      <div className="l-phases">
        {PHASES.map((p) => (
          <div className="l-phase" key={p.t} data-l-phase>
            <p className="p-title blk" data-p-title>
              {p.t}
            </p>
            <p className="body blk" data-p-body>
              {p.b}
            </p>
          </div>
        ))}
      </div>
      <div className="l-meter blk" data-l-meter aria-hidden>
        {PHASES.map((_, i) => (
          <span key={i}>
            <i data-l-tick={i} />
          </span>
        ))}
      </div>
    </div>
  );
}

const PIECES = [
  { name: 'Halo', em: false, body: 'A ring that twists to avoid meeting its own reflection.', spec: ['Ø 1.6 m', 'Rotation — continuous'] },
  { name: 'Bloom', em: true, body: 'Nine slow meridians swelling like breath beneath a mirror skin.', spec: ['Ø 1.4 m', 'Pulse — 0.35 Hz'] },
  { name: 'Drift', em: false, body: 'Half sphere, half opening. A droplet caught deciding what to become.', spec: ['H 2.1 m', 'State — unresolved'] },
  { name: 'Knot', em: true, body: 'A single surface tied through itself three times and never cut.', spec: ['Ø 1.5 m', 'Genus — one'] },
];

export function SculpturesCopy() {
  return (
    <div className="scene" aria-label="Digital Sculptures">
      <div className="s-head">
        <p className="label blk" data-s-label>
          04 — Digital Sculptures
        </p>
      </div>
      <div className="s-count blk" data-s-count aria-hidden>
        <div className="reel">
          <div data-s-count-n>
            {PIECES.map((_, i) => (
              <span key={i}>0{i + 1}</span>
            ))}
          </div>
        </div>
        <span>/ 04</span>
      </div>
      {PIECES.map((p, i) => (
        <article className={`piece ${i % 2 === 0 ? 'left' : 'right'}`} key={p.name} data-piece>
          <p className="label blk" data-pc-index>
            04.{i + 1} — Object
          </p>
          <h3 className="pc-name blk" data-pc-name>
            {p.em ? <em>{p.name}</em> : p.name}
          </h3>
          <div className="rule blk" data-pc-rule />
          <p className="body blk" data-pc-body>
            {p.body}
          </p>
          <div className="pc-spec label blk" data-pc-spec>
            {p.spec.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}

export function FinaleCopy({ onRestart }: { onRestart: () => void }) {
  return (
    <div className="scene" aria-label="Finale">
      <div className="f-copy">
        <p className="label blk" data-f-label>
          05 — The Finale
        </p>
        <h2 className="serif blk" data-f-h1>
          Everything returns
        </h2>
        <h2 className="serif blk" data-f-h2>
          to the <em>sphere.</em>
        </h2>
      </div>
      <div className="final-meta label" data-final-meta>
        <span>A study in liquid light</span>
        <button onClick={onRestart}>Begin again ↑</button>
        <span>MMXXVI</span>
      </div>
    </div>
  );
}

export function FinaleBack() {
  return (
    <p className="final-mark blk" data-final-mark aria-hidden style={{ position: 'absolute' }}>
      CHROME
    </p>
  );
}
