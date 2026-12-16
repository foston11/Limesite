import { gsap, ScrollTrigger } from './scroll';
import { stage } from './stage';
import { SCROLL_VH, GALLERY_X, FINALE_X } from './layout';
import { revealIn, revealOut, fadeIn, fadeOut, split } from './reveal';

const q = (sel: string) => document.querySelector(sel);
const qa = (sel: string) => Array.from(document.querySelectorAll(sel));

/**
 * The master score. One timeline, scrubbed 1:1 by scroll, where time is
 * measured in vh of scroll distance. WebGL state and typography share it,
 * so every transition is literally on the same clock.
 */
export function buildChoreography(onProgress: (vh: number) => void) {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  const S = stage;
  const io = 'power2.inOut';
  const sine = 'sine.inOut';

  /* -------------------------------------------------- 01 HERO */
  const heroChars = split(q('[data-hero-title]')!, 'chars');
  tl.to(S, { camZ: 4.9, camX: 0.25, camY: 0.1, envRot: 0.5, noiseAmp: 0.15, duration: 100, ease: sine }, 0);
  tl.to(heroChars, {
    yPercent: (i: number) => -40 - Math.abs(i - 2.5) * 18,
    opacity: 0,
    duration: 70,
    ease: 'power2.in',
    stagger: { each: 3, from: 'center' },
  }, 5);
  tl.fromTo(qa('[data-hero-meta]'), { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -10, duration: 30, ease: 'power2.in', immediateRender: false }, 0);
  tl.to(S, { glowY: 40, duration: 100, ease: sine }, 0);

  /* -------------------------------------------------- 02 THE MATERIAL */
  tl.to(S, { camX: -0.2, camY: 0.25, camZ: 4.1, lookX: -1.15, lookY: 0.05, duration: 170, ease: io }, 100);
  tl.to(S, { morph: 0.32, twist: 0.9, ribs: 0.7, noiseAmp: 0.17, noiseFreq: 1.15, duration: 170, ease: sine }, 100);
  tl.to(S, { envRot: 1.7, glowX: 66, glowY: 44, duration: 180, ease: sine }, 100);
  tl.to(S, { roll: -0.04, duration: 170, ease: sine }, 100);

  revealIn(tl, q('[data-m-label]'), 92, { dur: 20 });
  revealIn(tl, q('[data-m-h1]'), 98, { dur: 30, each: 1 });
  revealIn(tl, q('[data-m-h2]'), 112, { dur: 30, each: 1 });
  fadeIn(tl, q('[data-m-rule]'), 140, 30, 0);
  revealIn(tl, q('[data-m-body]'), 140, { type: 'words', dur: 30, each: 0.6 });
  qa('[data-m-spec]').forEach((el, i) => fadeIn(tl, el, 185 + i * 14, 20, 18));

  revealOut(tl, q('[data-m-label]'), 262, { dur: 14 });
  revealOut(tl, q('[data-m-h1]'), 266, { dur: 16 });
  revealOut(tl, q('[data-m-h2]'), 272, { dur: 16 });
  fadeOut(tl, [q('[data-m-rule]')!, q('[data-m-body]')!, ...qa('[data-m-spec]')], 262, 22);

  /* -------------------------------------------------- 02 -> 03 hand-off */
  tl.to(S, { camX: 0, camY: 0, camZ: 6, lookX: 0, lookY: 0, roll: 0, duration: 90, ease: io }, 272);
  tl.to(S, { morph: 0, twist: 0, ribs: 0, noiseAmp: 0.24, duration: 70, ease: io }, 272);
  tl.to(S, { mainScale: 0.55, duration: 48, ease: io }, 292);
  tl.to(S, { liquid: 1, duration: 46, ease: 'power2.out' }, 322);
  tl.to(S, { mainScale: 0, duration: 24, ease: 'power2.in' }, 340);
  tl.to(S, { glowX: 50, glowY: 50, duration: 80, ease: sine }, 290);

  /* -------------------------------------------------- 03 LIQUID MOTION */
  tl.to(S, { flow: 7, duration: 340, ease: 'none' }, 340);
  tl.to(S, { form: 1, duration: 90, ease: io }, 385);
  tl.to(S, { form: 2, duration: 90, ease: io }, 500);
  tl.to(S, { envRot: 3.4, duration: 300, ease: sine }, 360);
  tl.to(S, { glow: 0.7, vignette: 0.7, duration: 120, ease: sine }, 400);
  tl.to(S, { glow: 1, vignette: 0.55, duration: 80, ease: sine }, 600);

  revealIn(tl, q('[data-l-label]'), 352, { dur: 20 });
  revealIn(tl, q('[data-l-h1]'), 358, { dur: 30, each: 1 });
  revealIn(tl, q('[data-l-h2]'), 370, { dur: 30, each: 1 });
  fadeIn(tl, q('[data-l-meter]'), 372, 24, 0);

  const phases = qa('[data-l-phase]');
  const phaseWin: [number, number][] = [[372, 440], [455, 540], [555, 625]];
  phases.forEach((el, i) => {
    const [a, b] = phaseWin[i];
    revealIn(tl, el.querySelector('[data-p-title]'), a, { dur: 22 });
    fadeIn(tl, el.querySelector('[data-p-body]'), a + 8, 20, 12);
    revealOut(tl, el.querySelector('[data-p-title]'), b, { dur: 14 });
    fadeOut(tl, el.querySelector('[data-p-body]'), b, 14);
    tl.to(`[data-l-tick="${i}"]`, { scaleX: 1, duration: b - a, ease: 'none' }, a);
  });
  revealOut(tl, q('[data-l-label]'), 628, { dur: 14 });
  revealOut(tl, q('[data-l-h1]'), 630, { dur: 16 });
  revealOut(tl, q('[data-l-h2]'), 636, { dur: 16 });
  fadeOut(tl, q('[data-l-meter]'), 630, 20);

  // ring opens past the lens -> exhibition revealed behind it
  tl.to(S, { form: 3, duration: 80, ease: 'power2.in' }, 612);
  tl.to(S, { liquid: 0, duration: 30, ease: 'power1.in' }, 668);
  tl.set(S, { mainX: FINALE_X, mainZ: -6, morph: 0, noiseAmp: 0.14, noiseFreq: 1.1 }, 680);
  tl.to(S, { camX: GALLERY_X[0], lookX: GALLERY_X[0], camZ: 5.6, camY: 0.05, duration: 110, ease: io }, 610);
  tl.to(S, { gallery: 1, duration: 60, ease: 'power2.out' }, 650);

  /* -------------------------------------------------- 04 DIGITAL SCULPTURES */
  revealIn(tl, q('[data-s-label]'), 690, { dur: 20 });
  fadeIn(tl, q('[data-s-count]'), 695, 20, 0);
  const pieces = qa('[data-piece]');
  const holds: [number, number][] = [[705, 790], [845, 905], [955, 1015], [1062, 1112]];
  pieces.forEach((el, i) => {
    const [a, b] = holds[i];
    revealIn(tl, el.querySelector('[data-pc-index]'), a, { dur: 18 });
    revealIn(tl, el.querySelector('[data-pc-name]'), a + 4, { dur: 30, each: 1.4 });
    fadeIn(tl, el.querySelector('[data-pc-rule]'), a + 12, 24, 0);
    revealIn(tl, el.querySelector('[data-pc-body]'), a + 14, { type: 'words', dur: 26, each: 0.5 });
    fadeIn(tl, el.querySelector('[data-pc-spec]'), a + 22, 20, 10);
    {
      revealOut(tl, el.querySelector('[data-pc-index]'), b, { dur: 12 });
      revealOut(tl, el.querySelector('[data-pc-name]'), b + 2, { dur: 14 });
      fadeOut(tl, [el.querySelector('[data-pc-rule]')!, el.querySelector('[data-pc-body]')!, el.querySelector('[data-pc-spec]')!], b, 16);
    }
    tl.to('[data-s-count-n]', { yPercent: -25 * i, duration: 30, ease: io }, a - 30);
    // travel to the next piece, with a soft dolly breath between
    if (i < pieces.length - 1) {
      const x = GALLERY_X[i + 1];
      tl.to(S, { camX: x, lookX: x, duration: holds[i + 1][0] - b, ease: 'power3.inOut' }, b);
      tl.to(S, { camZ: 6.6, duration: (holds[i + 1][0] - b) / 2, ease: 'sine.out', yoyo: true, repeat: 1 }, b);
      tl.to(S, { envRot: `+=${0.9}`, duration: holds[i + 1][0] - b, ease: io }, b);
    }
  });
  revealOut(tl, q('[data-s-label]'), 1110, { dur: 14 });
  fadeOut(tl, q('[data-s-count]'), 1110, 14);

  /* -------------------------------------------------- 04 -> 05 */
  tl.to(S, { camX: FINALE_X, lookX: FINALE_X, lookZ: -6, camZ: 15, camY: 0.4, duration: 95, ease: io }, 1108);
  tl.to(S, { gallery: 0, duration: 50, ease: 'power2.in' }, 1112);
  tl.to(S, { mainScale: 3.1, duration: 90, ease: 'power3.out' }, 1120);
  tl.to(S, { envRot: '+=1.2', glowY: 46, duration: 100, ease: sine }, 1108);

  /* -------------------------------------------------- 05 FINALE */
  tl.to(S, { camZ: 1.2, camY: 0, duration: 85, ease: 'power2.inOut' }, 1205);
  tl.to(S, { noiseAmp: 0.22, ripple: 0.8, duration: 60, ease: sine }, 1205);
  tl.to(S, { morph: 1, mainRotX: Math.PI / 2, noiseAmp: 0.025, ripple: 0, twist: 0.15, duration: 85, ease: 'power2.inOut' }, 1268);
  tl.to(S, { camZ: 5.8, duration: 75, ease: 'power2.inOut' }, 1290);
  tl.to(S, { env: 0.3, exposure: 0.92, glow: 0.18, vignette: 0.9, duration: 100, ease: sine }, 1262);

  revealIn(tl, q('[data-f-label]'), 1180, { dur: 20 });
  revealIn(tl, q('[data-f-h1]'), 1186, { dur: 30, each: 1 });
  revealIn(tl, q('[data-f-h2]'), 1198, { dur: 30, each: 1 });
  revealOut(tl, q('[data-f-label]'), 1262, { dur: 12 });
  revealOut(tl, q('[data-f-h1]'), 1264, { dur: 14 });
  revealOut(tl, q('[data-f-h2]'), 1270, { dur: 14 });

  revealIn(tl, q('[data-final-mark]'), 1322, { dur: 34, each: 2.2, from: 'center' });
  fadeIn(tl, qa('[data-final-meta]'), 1345, 20, 10);

  tl.set({}, {}, SCROLL_VH);

  const st = ScrollTrigger.create({
    start: 0,
    end: 'max',
    animation: tl,
    scrub: true,
    onUpdate: (self) => onProgress(self.progress * SCROLL_VH),
  });
  onProgress(0);

  return () => {
    st.kill();
    tl.kill();
  };
}
