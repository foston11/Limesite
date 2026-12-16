import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { runtime } from './stage';

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

let lenis: Lenis | null = null;

/** Lenis driven by GSAP's ticker so ScrollTrigger and the scroll share one clock. */
export function startSmoothScroll() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  if (runtime.reducedMotion) {
    // native scrolling; ScrollTrigger still syncs to it
    return () => {};
  }

  lenis = new Lenis({ lerp: 0.05, wheelMultiplier: 0.75, touchMultiplier: 1.2 });
  lenis.on('scroll', ScrollTrigger.update);
  const raf = (time: number) => lenis?.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  return () => {
    gsap.ticker.remove(raf);
    lenis?.destroy();
    lenis = null;
  };
}

export function lockScroll(locked: boolean) {
  document.documentElement.classList.toggle('is-locked', locked);
  if (!lenis) return;
  if (locked) lenis.stop();
  else lenis.start();
}

/** Scroll to an absolute offset in px (smooth unless reduced motion). */
export function scrollToPx(y: number) {
  if (lenis) {
    lenis.scrollTo(y, { duration: 3.4, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) });
  } else {
    window.scrollTo({ top: y, behavior: runtime.reducedMotion ? 'auto' : 'smooth' });
  }
}

export { gsap, ScrollTrigger, SplitText };
