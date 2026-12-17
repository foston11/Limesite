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
  camZ: 4.8,
  lookX: 0,
  lookY: 0,
  lookZ: 0,
  roll: 0,
  fov: 32,

  // 01/02 the whole lime
  hero: 1, // presence 0..1 (scale)
  heroX: 0,
  heroY: 0,
  heroZ: 0,
  heroSpin: 0, // scroll-driven yaw, added to idle spin
  heroTilt: 0.18, // pitch
  heroScale: 1,
  wet: 0.35, // surface droplets presence 0..1

  // 03 inside
  cut: 0, // blade sweep 0..1 (DOM + GL flash)
  halves: 0, // presence 0..1
  split: 0, // 0 closed, 1 fully parted
  face: 0, // 0 cut faces toward each other, 1 hero half faces camera
  juice: 0, // floating droplets presence
  pulpGlow: 0.35,

  // 04 citrus world
  world: 0, // presence
  converge: 0, // 05: field gathers into a halo around the lime
  flowZ: 0, // world drift along z

  // light
  keyAngle: 0.7, // radians around Y
  keyHeight: 0.55,
  key: 2.6,
  rim: 2.2,
  rimHue: 0, // 0 neutral-cool, 1 lime green
  env: 0.55,
  exposure: 1,

  // atmosphere (DOM background)
  glow: 1,
  glowX: 50,
  glowY: 48,
  vignette: 0.6,
  dust: 1,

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
  lowPower: false,
  ready: false,
  loaded: 0, // asset bytes progress 0..1
  fit: 1, // portrait camera pull-back factor (set by the camera rig)
  heroRot: { x: 0, y: 0, z: 0 }, // live orientation of the whole lime, so the cut halves can start exactly in its pose
};

/** Direct-manipulation state: written by pointer input, read by WebGL and DOM each frame. */
export const fx = {
  down: false,
  press: 0, // smoothed 0..1 while the pointer is held
  kick: 0, // decaying impulse from clicks
  spinV: 0, // drag angular velocity (rad/s)
  spin: 0, // accumulated drag rotation
};
