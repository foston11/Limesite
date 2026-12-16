/**
 * The fixed typographic layer. Every block starts hidden (.blk) and is
 * revealed and retired by the master scroll timeline (lib/choreography.ts).
 */

export function HeroBack() {
  return (
    <h1 className="hero-title blk" data-hero-title aria-label="Limeverse">
      LIMEVERSE
    </h1>
  );
}

export function HeroCopy() {
  return (
    <div className="scene" aria-label="The Lime">
      <p className="hero-kicker label blk" data-hero-kicker>
        An immersive study of a single fruit
      </p>
      <div className="hero-hint blk" data-hero-hint aria-hidden>
        <span className="label">Scroll</span>
        <i />
      </div>
    </div>
  );
}

export function DiscoverCopy() {
  return (
    <div className="scene" aria-label="Discover">
      <div className="d-copy">
        <p className="label blk" data-d-label>
          02 — Discover
        </p>
        <h2 className="serif blk" data-d-h1>
          Grown slow,
        </h2>
        <h2 className="serif blk" data-d-h2>
          ripened in <em>shade.</em>
        </h2>
      </div>
      <div className="macro-notes">
        <p className="note blk" data-d-note="0">
          <span className="label">Flavedo</span>
          <span className="note-t">the fragrant outer peel</span>
        </p>
        <p className="note blk" data-d-note="1">
          <span className="label">Oil glands</span>
          <span className="note-t">where the scent is kept</span>
        </p>
      </div>
    </div>
  );
}

export function InsideCopy() {
  return (
    <div className="scene" aria-label="Inside the Lime">
      <div className="i-copy">
        <p className="label blk" data-i-label>
          03 — Inside the Lime
        </p>
        <h2 className="serif blk" data-i-h1>
          Every segment
        </h2>
        <h2 className="serif blk" data-i-h2>
          holds a <em>storm.</em>
        </h2>
      </div>
      <div className="i-notes">
        <p className="note blk" data-i-note="0">
          <span className="label">Juice vesicles</span>
          <span className="note-t">thousands of sealed drops</span>
        </p>
        <p className="note blk" data-i-note="1">
          <span className="label">Segment walls</span>
          <span className="note-t">thin as breath</span>
        </p>
      </div>
    </div>
  );
}

export function WorldCopy() {
  return (
    <div className="scene" aria-label="Citrus World">
      <div className="w-copy">
        <p className="label blk" data-w-label>
          04 — Citrus World
        </p>
        <h2 className="serif blk" data-w-h1>
          A world grown
        </h2>
        <h2 className="serif blk" data-w-h2>
          in <em>green.</em>
        </h2>
      </div>
      <p className="w-hint label blk" data-w-hint>
        <span className="hint-mouse">Move to part the grove · click to scatter</span>
        <span className="hint-touch">Tap to scatter the grove</span>
      </p>
    </div>
  );
}

export function FinaleCopy() {
  return (
    <div className="scene" aria-label="Finale">
      <div className="f-copy">
        <p className="label blk" data-f-label>
          05 — Return
        </p>
        <h2 className="serif blk" data-f-h1>
          Everything returns
        </h2>
        <h2 className="serif blk" data-f-h2>
          to the <em>lime.</em>
        </h2>
      </div>
    </div>
  );
}

export function FinaleBack() {
  return (
    <p className="final-mark blk" data-final-mark aria-hidden>
      LIMEVERSE
    </p>
  );
}

const CREDITS = [
  { t: 'Lime (Game Ready / 2K PBR)', a: 'Meerschaum Digital', u: 'https://sketchfab.com/3d-models/lime-game-ready-2k-pbr-d879c2985526427b96a39733dc2a075c' },
  { t: 'Green Limes', a: 'DigitalSouls', u: 'https://sketchfab.com/3d-models/green-limes-54c4941347d441a7b3ec8341491382ef' },
  { t: 'Limes should be free', a: 'LordCinn', u: 'https://sketchfab.com/3d-models/limes-should-be-free-ff79de6334604137adef2d0ddde70991' },
];

export function Credits() {
  return (
    <footer className="credits blk" data-credits>
      <span className="label">3D scans via Sketchfab · CC BY 4.0</span>
      <ul>
        {CREDITS.map((c) => (
          <li key={c.u}>
            <a href={c.u} target="_blank" rel="noreferrer">
              “{c.t}” — {c.a}
            </a>
          </li>
        ))}
      </ul>
    </footer>
  );
}
