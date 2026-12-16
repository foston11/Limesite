/**
 * Single mutable source of truth for the whole choreography.
 *
 * The master GSAP timeline (scrubbed by scroll) writes into `stage`;
 * the WebGL frame loop and the atmosphere layer read from it every frame.
 * Nothing here goes through React state, so scrolling never re-renders.
 */
export const stage = {
  // camera (pre-fit: multiplied by an aspect fit factor in the rig)
  camX: 0,
  camY: 0,
  camZ: 6,
  lookX: 0,
  lookY: 0,
  lookZ: 0,
  roll: 0,

  // hero / finale sculpture
  mainX: 0,
  mainY: 0,
  mainZ: 0,
  mainScale: 1,
  mainRotX: 0,
  morph: 0, // 0 sphere -> 1 torus
  twist: 0,
  noiseAmp: 0.12,
  noiseFreq: 0.95,
  ripple: 0,
  ribs: 0,
  stretch: 1,

  // liquid field (raymarched)
  liquid: 0, // presence 0..1
  form: 0, // 0 merged, 1 dispersed, 2 orbit ring, 3 ring expands past camera
  flow: 0, // scroll-driven phase

  // gallery
  gallery: 0, // 0..1 visibility

  // light
  env: 1, // environment intensity
  envRot: 0,
  exposure: 1,

  // atmosphere (DOM background)
  glow: 1,
  glowX: 50,
  glowY: 46,
  vignette: 0.55,

  // intro multiplier (preloader -> hero)
  intro: 0,
};

export type Stage = typeof stage;

/** Smoothed pointer in normalized device coords (-1..1). */
export const pointer = {
  x: 0,
  y: 0,
  tx: 0,
  ty: 0,
};

/** Runtime flags shared between the DOM layer and WebGL. */
export const runtime = {
  reducedMotion: false,
  isTouch: false,
  ready: false,
};

/** Direct-manipulation state: written by pointer input, read by WebGL and DOM each frame. */
export const fx = {
  down: false,
  press: 0, // smoothed 0..1 while the pointer is held
  kick: 0, // decaying impulse from clicks
  spinV: 0, // drag angular velocity (rad/s)
  spin: 0, // accumulated drag rotation
};
