/**
 * The fixed typographic layer: one word per chapter. Every block starts hidden
 * (.blk) and is revealed and retired by the master scroll timeline
 * (lib/choreography.ts). The first scene carries no type at all.
 */

export function HeroCopy() {
  return <h1 className="sr">Lime</h1>;
}

export function DiscoverCopy() {
  return (
    <div className="scene" aria-label="Peel">
      <h2 className="d-copy blk" data-d-h>
        Peel
      </h2>
    </div>
  );
}

export function InsideCopy() {
  return (
    <div className="scene" aria-label="Pulp">
      <h2 className="i-copy blk" data-i-h>
        Pulp
      </h2>
    </div>
  );
}

export function WorldCopy() {
  return (
    <div className="scene" aria-label="Grove">
      <h2 className="w-copy blk" data-w-h>
        Grove
      </h2>
    </div>
  );
}

export function FinaleCopy() {
  return (
    <div className="scene" aria-label="Lime">
      <h2 className="f-copy blk" data-f-h>
        Lime
      </h2>
    </div>
  );
}

const CREDITS = [
  { t: 'Meerschaum Digital', u: 'https://sketchfab.com/3d-models/lime-game-ready-2k-pbr-d879c2985526427b96a39733dc2a075c' },
  { t: 'DigitalSouls', u: 'https://sketchfab.com/3d-models/green-limes-54c4941347d441a7b3ec8341491382ef' },
  { t: 'LordCinn', u: 'https://sketchfab.com/3d-models/limes-should-be-free-ff79de6334604137adef2d0ddde70991' },
];

/** Attribution required by CC BY 4.0, kept to a single quiet line. */
export function Credits() {
  return (
    <footer className="credits blk" data-credits>
      {CREDITS.map((c) => (
        <a key={c.u} href={c.u} target="_blank" rel="noreferrer">
          {c.t}
        </a>
      ))}
    </footer>
  );
}
