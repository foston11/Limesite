import { gsap, ScrollTrigger } from './scroll';
import { stage } from './stage';
import { SCROLL_VH } from './layout';
import { revealIn, revealOut, fadeIn, fadeOut, split } from './reveal';

const q = (sel: string) => document.querySelector(sel);

/**
 * The master score. One timeline, scrubbed by scroll, where time is measured
 * in vh of scroll distance. Camera, light, models, droplets and typography all
 * share this clock, so the page reads as one continuous shot.
 */
export function buildChoreography(onProgress: (vh: number) => void) {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  const S = stage;
  const io = 'power2.inOut';
  const sine = 'sine.inOut';
  const narrow = window.innerWidth < 860;
  const side = narrow ? 0 : 1; // lateral composition only where there is room

  /* ================================================= 01 THE LIME (0–100) */
  const heroChars = split(q('[data-hero-title]')!, 'chars');
  tl.to(heroChars, {
    yPercent: (i: number) => -30 - Math.abs(i - 4) * 12,
    opacity: 0,
    duration: 70,
    ease: 'power2.inOut',
    stagger: { each: 3, from: 'center' },
  }, 4);
  fadeOut(tl, q('[data-hero-kicker]'), 2, 24);
  fadeOut(tl, q('[data-hero-hint]'), 0, 18);
  tl.to(S, { camZ: 5.3, camY: 0.12, heroSpin: 0.6, keyAngle: 1.0, glowY: 46, duration: 100, ease: sine }, 0);

  /* ================================================= 02 DISCOVER (100–400) */
  // approach: the lime turns into the light
  tl.to(S, { camZ: 3.4, camX: -0.5 * side, lookX: -0.62 * side, camY: 0.2, duration: 100, ease: io }, 100);
  tl.to(S, { heroSpin: 1.9, keyAngle: 1.75, keyHeight: 0.8, rimHue: 0.3, wet: 0.75, duration: 110, ease: sine }, 100);
  tl.to(S, { glowX: 50 + 14 * side, duration: 100, ease: sine }, 100);
  revealIn(tl, q('[data-d-label]'), 112, { dur: 18 });
  revealIn(tl, q('[data-d-h1]'), 116, { dur: 26, each: 1 });
  revealIn(tl, q('[data-d-h2]'), 126, { dur: 26, each: 1 });
  revealOut(tl, q('[data-d-label]'), 196, { dur: 12 });
  revealOut(tl, q('[data-d-h1]'), 198, { dur: 14 });
  revealOut(tl, q('[data-d-h2]'), 203, { dur: 14 });

  // macro: the lens settles a breath above the peel; light glides across it
  tl.to(S, { camX: 1.25 * (side ? 1 : 0.6), camY: 0.6, camZ: 1.95, lookX: 0.55 * (side ? 1 : 0.4), lookY: 0.25, lookZ: 0.2, fov: 26, roll: 0.06, duration: 85, ease: 'power3.inOut' }, 200);
  tl.to(S, { wet: 1, rimHue: 0.55, env: 0.38, key: 1.9, rim: 3.2, glow: 0.65, vignette: 0.8, duration: 80, ease: sine }, 205);
  tl.to(S, { keyAngle: 2.55, keyHeight: 0.35, duration: 110, ease: sine }, 215);
  tl.to(S, { heroSpin: 2.6, duration: 100, ease: 'none' }, 210);
  tl.to(S, { camX: 0.9 * (side ? 1 : 0.6), camY: 0.85, lookX: 0.38 * (side ? 1 : 0.4), lookY: 0.4, duration: 70, ease: sine }, 268);
  fadeIn(tl, q('[data-d-note="0"]'), 232, 14, 10);
  fadeOut(tl, q('[data-d-note="0"]'), 262, 12);
  fadeIn(tl, q('[data-d-note="1"]'), 268, 14, 10);
  fadeOut(tl, q('[data-d-note="1"]'), 300, 12);

  // pull back, square up for the cut
  tl.to(S, { camX: 0, camY: 0.08, camZ: 4.7, lookX: 0, lookY: 0, lookZ: 0, fov: 32, roll: 0, duration: 70, ease: 'power3.inOut' }, 300);
  tl.to(S, { heroSpin: 3.1, wet: 0.35, keyAngle: 0.9, keyHeight: 0.6, env: 0.55, key: 2.6, rim: 2.2, glow: 1, vignette: 0.6, glowX: 50, duration: 70, ease: io }, 300);

  /* ================================================= the cut (370–395) */
  tl.to(S, { cut: 1, duration: 26, ease: 'power1.inOut' }, 368);
  tl.set(S, { hero: 0, halves: 1, split: 0, face: 0, wet: 0 }, 381);

  /* ================================================= 03 INSIDE (400–740) */
  tl.to(S, { split: 1, duration: 60, ease: 'power3.out' }, 382);
  tl.to(S, { face: 1, duration: 95, ease: io }, 430);
  tl.to(S, { camZ: 3.2, camY: 0.05, camX: 0.5 * side, lookX: 0.9 * side, duration: 90, ease: io }, 430);
  tl.to(S, { rimHue: 1, keyAngle: 0.5, keyHeight: 0.75, key: 2.0, env: 0.45, pulpGlow: 0.3, glowY: 50, glowX: 50 - 12 * side, duration: 90, ease: sine }, 430);
  revealIn(tl, q('[data-i-label]'), 470, { dur: 18 });
  revealIn(tl, q('[data-i-h1]'), 474, { dur: 26, each: 1 });
  revealIn(tl, q('[data-i-h2]'), 484, { dur: 26, each: 1 });

  // macro pulp: slow lateral glide over the vesicles, juice hanging in the air
  tl.to(S, { camZ: 2.35, camX: 0.55, camY: 0.3, lookX: 0.2, lookY: 0.05, fov: 30, roll: -0.03, glowX: 50, duration: 80, ease: 'power3.inOut' }, 520);
  tl.to(S, { juice: 1, duration: 60, ease: 'power2.out' }, 505);
  tl.to(S, { camX: -0.45, camY: -0.18, camZ: 2.0, lookX: -0.12, lookY: -0.05, roll: 0.03, duration: 110, ease: sine }, 590);
  tl.to(S, { keyAngle: -1.15, keyHeight: 0.4, key: 2.2, pulpGlow: 0.4, env: 0.34, rim: 3, glow: 0.7, exposure: 0.92, duration: 120, ease: sine }, 560);
  revealOut(tl, q('[data-i-label]'), 560, { dur: 12 });
  revealOut(tl, q('[data-i-h1]'), 562, { dur: 14 });
  revealOut(tl, q('[data-i-h2]'), 566, { dur: 14 });
  fadeIn(tl, q('[data-i-note="0"]'), 584, 14, 10);
  fadeOut(tl, q('[data-i-note="0"]'), 618, 12);
  fadeIn(tl, q('[data-i-note="1"]'), 624, 14, 10);
  fadeOut(tl, q('[data-i-note="1"]'), 660, 12);

  // out of the fruit and into the grove
  tl.to(S, { camX: 0, camY: 0.3, camZ: 9, lookX: 0, lookY: 0, lookZ: 0, fov: 34, roll: 0, duration: 90, ease: 'power2.inOut' }, 664);
  tl.to(S, { juice: 0, duration: 36, ease: 'power1.in' }, 668);
  tl.to(S, { halves: 0, duration: 46, ease: 'power2.in' }, 686);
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
  revealIn(tl, q('[data-w-label]'), 762, { dur: 18 });
  revealIn(tl, q('[data-w-h1]'), 766, { dur: 26, each: 1 });
  revealIn(tl, q('[data-w-h2]'), 776, { dur: 26, each: 1 });
  fadeIn(tl, q('[data-w-hint]'), 800, 20, 8);
  revealOut(tl, q('[data-w-label]'), 900, { dur: 12 });
  revealOut(tl, q('[data-w-h1]'), 902, { dur: 14 });
  revealOut(tl, q('[data-w-h2]'), 906, { dur: 14 });
  fadeOut(tl, q('[data-w-hint]'), 1040, 16);

  /* ================================================= 05 FINALE (1090–1300) */
  // the lime is waiting ahead of the dolly; the grove gathers around it
  tl.set(S, { heroX: 0, heroY: 0, heroZ: -24, heroSpin: 0, wet: 0.5, heroTilt: 0.12 }, 1060);
  tl.to(S, { converge: 1, duration: 120, ease: 'power2.inOut' }, 1080);
  tl.to(S, { hero: 1, duration: 80, ease: 'power3.out' }, 1110);
  tl.to(S, { camZ: -20.2, camY: 0.05, lookZ: -24, duration: 80, ease: io }, 1095);
  tl.to(S, { camZ: -14.6, camY: 0.55, lookY: 0.05, duration: 110, ease: 'power2.inOut' }, 1180);
  tl.to(S, { heroSpin: 1.4, duration: 200, ease: 'none' }, 1100);
  tl.to(S, { keyAngle: 0.75, keyHeight: 0.6, rimHue: 0.8, env: 0.6, glow: 1.1, glowX: 50, glowY: 47, vignette: 0.62, dust: 1.3, duration: 120, ease: sine }, 1100);
  revealIn(tl, q('[data-f-label]'), 1124, { dur: 18 });
  revealIn(tl, q('[data-f-h1]'), 1128, { dur: 26, each: 1 });
  revealIn(tl, q('[data-f-h2]'), 1138, { dur: 26, each: 1 });
  revealOut(tl, q('[data-f-label]'), 1206, { dur: 12 });
  revealOut(tl, q('[data-f-h1]'), 1208, { dur: 14 });
  revealOut(tl, q('[data-f-h2]'), 1212, { dur: 14 });
  revealIn(tl, q('[data-final-mark]'), 1236, { dur: 34, each: 2.2, from: 'center' });
  fadeIn(tl, q('[data-credits]'), 1262, 24, 10);

  tl.set({}, {}, SCROLL_VH);

  const st = ScrollTrigger.create({
    start: 0,
    end: 'max',
    animation: tl,
    scrub: 1.4,
    onUpdate: (self) => onProgress(self.progress * SCROLL_VH),
  });
  onProgress(0);

  return () => {
    st.kill();
    tl.kill();
  };
}
