import { gsap, ScrollTrigger } from './scroll';
import { stage } from './stage';
import { SCROLL_VH } from './layout';
import { revealIn, revealOut, fadeIn } from './reveal';

const q = (sel: string) => document.querySelector(sel);

/**
 * The master score. One timeline, scrubbed by scroll, where time is measured
 * in vh of scroll distance. Camera, light, models, droplets and typography all
 * share this clock, so the page reads as one continuous shot.
 */
export function buildChoreography(onProgress: (vh: number) => void) {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  const S = stage;
  const io = 'sine.inOut';
  const sine = 'sine.inOut';
  const narrow = window.innerWidth < 860;
  const side = narrow ? 0 : 1; // lateral composition only where there is room

  /* ================================================= 01 THE LIME (0–100) */
  tl.to(S, { camZ: 4.1, camY: 0.1, heroSpin: 0.6, keyAngle: 1.0, glowY: 46, duration: 100, ease: sine }, 0);

  /* ================================================= 02 DISCOVER (100–400) */
  // approach: the lime turns into the light
  tl.to(S, { camZ: 3.4, camX: -0.5 * side, lookX: -0.62 * side, camY: 0.2, duration: 100, ease: io }, 100);
  tl.to(S, { heroSpin: 1.9, keyAngle: 1.75, keyHeight: 0.8, rimHue: 0.3, wet: 0.75, duration: 110, ease: sine }, 100);
  tl.to(S, { glowX: 50 + 14 * side, duration: 100, ease: sine }, 100);
  revealIn(tl, q('[data-d-h]'), 116, { dur: 26, each: 1.4 });
  revealOut(tl, q('[data-d-h]'), 198, { dur: 14 });

  // macro: the lens settles a breath above the peel; light glides across it
  tl.to(S, { camX: 0.8 * (side ? 1 : 0.6), camY: 0.4, camZ: 3.0, lookX: 0.45 * (side ? 1 : 0.4), lookY: 0.2, lookZ: 0.15, fov: 28, roll: 0.04, duration: 85, ease: 'sine.inOut' }, 200);
  tl.to(S, { wet: 1, rimHue: 0.55, env: 0.38, key: 1.9, rim: 3.2, glow: 0.65, vignette: 0.8, duration: 80, ease: sine }, 205);
  tl.to(S, { keyAngle: 2.55, keyHeight: 0.35, duration: 110, ease: sine }, 215);
  tl.to(S, { heroSpin: 2.6, duration: 100, ease: 'none' }, 210);
  tl.to(S, { camX: 0.7 * (side ? 1 : 0.5), camY: 0.6, lookX: 0.3 * (side ? 1 : 0.4), lookY: 0.3, duration: 70, ease: sine }, 268);

  // pull back, square up for the cut
  tl.to(S, { camX: 0, camY: 0.08, camZ: 4.7, lookX: 0, lookY: 0, lookZ: 0, fov: 32, roll: 0, duration: 70, ease: 'sine.inOut' }, 300);
  tl.to(S, { heroSpin: 3.1, wet: 0.35, keyAngle: 0.9, keyHeight: 0.6, env: 0.55, key: 2.6, rim: 2.2, glow: 1, vignette: 0.6, glowX: 50, duration: 70, ease: io }, 300);

  /* ================================================= the cut (370–395) */
  // a burst of exposure inside the canvas hides the swap from whole fruit to cut halves
  // the halves start closed, in the lime's exact pose; only the material changes under the flash
  tl.to(S, { exposure: 1.7, duration: 12, ease: 'sine.in' }, 368);
  tl.set(S, { hero: 0, halves: 1, split: 0, face: 0, wet: 0 }, 380);
  tl.to(S, { exposure: 1, duration: 34, ease: 'sine.out' }, 380);

  /* ================================================= 03 INSIDE (400–740) */
  tl.to(S, { split: 1, duration: 84, ease: 'power2.out' }, 388);
  tl.to(S, { camZ: 4.3, duration: 70, ease: sine }, 384);
  tl.to(S, { face: 1, duration: 100, ease: 'sine.inOut' }, 440);
  tl.to(S, { camZ: 3.3, camY: 0.05, camX: 0.5 * side, lookX: 0.9 * side, duration: 100, ease: 'sine.inOut' }, 440);
  tl.to(S, { rimHue: 1, keyAngle: 0.5, keyHeight: 0.75, key: 2.0, env: 0.45, pulpGlow: 0.2, glowY: 50, glowX: 50 - 12 * side, duration: 90, ease: sine }, 430);
  revealIn(tl, q('[data-i-h]'), 474, { dur: 26, each: 1.4 });

  // macro pulp: slow lateral glide over the vesicles, juice hanging in the air
  tl.to(S, { camZ: 3.0, camX: 0.5, camY: 0.28, lookX: 0.2, lookY: 0.05, fov: 30, roll: -0.03, glowX: 50, duration: 80, ease: 'sine.inOut' }, 530);
  tl.to(S, { juice: 1, duration: 70, ease: 'sine.out' }, 520);
  tl.to(S, { camX: -0.4, camY: -0.15, camZ: 2.6, lookX: -0.12, lookY: -0.05, roll: 0.03, duration: 110, ease: sine }, 600);
  tl.to(S, { keyAngle: -1.15, keyHeight: 0.4, key: 2.2, pulpGlow: 0.25, env: 0.34, rim: 3, glow: 0.7, exposure: 0.85, duration: 120, ease: sine }, 560);
  revealOut(tl, q('[data-i-h]'), 560, { dur: 14 });

  // out of the fruit and into the grove
  tl.to(S, { camX: 0, camY: 0.3, camZ: 9, lookX: 0, lookY: 0, lookZ: 0, fov: 34, roll: 0, duration: 90, ease: 'power2.inOut' }, 664);
  tl.to(S, { juice: 0, duration: 36, ease: 'power1.in' }, 668);
  tl.to(S, { halves: 0, duration: 60, ease: 'sine.in' }, 680);
  tl.to(S, { world: 1, duration: 90, ease: 'power1.out' }, 670);
  tl.to(S, { glow: 1.25, vignette: 0.5, glowY: 40, env: 0.65, exposure: 1, key: 2.6, rim: 2.2, keyAngle: 0.6, keyHeight: 0.9, duration: 90, ease: sine }, 680);

  /* ================================================= 04 CITRUS WORLD (740–1120) */
  // a single long dolly through the field, looking eight units ahead
  tl.to(S, { camZ: -16, lookZ: -24, duration: 340, ease: 'power1.inOut' }, 750);
  tl.to(S, { camX: 1.3, lookX: 0.4, roll: -0.05, duration: 120, ease: sine }, 750);
  tl.to(S, { camX: -1.1, lookX: -0.6, camY: -0.3, roll: 0.045, duration: 130, ease: sine }, 870);
  tl.to(S, { camX: 0, lookX: 0, camY: 0.2, lookY: 0, roll: 0, duration: 90, ease: sine }, 1000);
  tl.to(S, { keyAngle: 2.1, glowX: 38, duration: 170, ease: sine }, 760);
  tl.to(S, { keyAngle: 0.8, glowX: 60, duration: 170, ease: sine }, 930);
  revealIn(tl, q('[data-w-h]'), 766, { dur: 26, each: 1.4 });
  revealOut(tl, q('[data-w-h]'), 902, { dur: 14 });

  /* ================================================= 05 FINALE (1090–1300) */
  // the lime is waiting ahead of the dolly; the grove gathers around it
  tl.set(S, { heroX: 0, heroY: 0, heroZ: -24, heroSpin: 0, wet: 0.5, heroTilt: 0.12 }, 1060);
  tl.to(S, { converge: 1, duration: 120, ease: 'power2.inOut' }, 1080);
  tl.to(S, { hero: 1, duration: 80, ease: 'power3.out' }, 1110);
  tl.to(S, { camZ: -20.2, camY: 0.05, lookZ: -24, duration: 80, ease: io }, 1095);
  tl.to(S, { camZ: -14.6, camY: 0.55, lookY: 0.05, duration: 110, ease: 'power2.inOut' }, 1180);
  tl.to(S, { heroSpin: 1.4, duration: 200, ease: 'none' }, 1100);
  tl.to(S, { keyAngle: 0.75, keyHeight: 0.6, rimHue: 0.8, env: 0.6, glow: 1.1, glowX: 50, glowY: 47, vignette: 0.62, dust: 1.3, duration: 120, ease: sine }, 1100);
  revealIn(tl, q('[data-f-h]'), 1150, { dur: 30, each: 1.6 });
  fadeIn(tl, q('[data-credits]'), 1250, 24, 10);

  tl.set({}, {}, SCROLL_VH);

  const st = ScrollTrigger.create({
    start: 0,
    end: 'max',
    animation: tl,
    scrub: 0.6,
    onUpdate: (self) => onProgress(self.progress * SCROLL_VH),
  });
  onProgress(0);

  return () => {
    st.kill();
    tl.kill();
  };
}
