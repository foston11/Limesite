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
      </div>
    </div>
  );
}

const PHASES = ['I. Cohesion', 'II. Dispersal', 'III. Orbit'];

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
        {PHASES.map((t) => (
          <div className="l-phase" key={t} data-l-phase>
            <p className="p-title blk" data-p-title>
              {t}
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
  { name: 'Halo', em: false },
  { name: 'Bloom', em: true },
  { name: 'Drift', em: false },
  { name: 'Knot', em: true },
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
            04.{i + 1}
          </p>
          <h3 className="pc-name blk" data-pc-name>
            {p.em ? <em>{p.name}</em> : p.name}
          </h3>
        </article>
      ))}
    </div>
  );
}

export function FinaleCopy() {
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
