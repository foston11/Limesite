import { SplitText } from './scroll';
import { runtime } from './stage';

/**
 * Reusable typographic choreography for scroll-scrubbed timelines.
 * Time units are vh of scroll, so `at` and `dur` read as scroll distance.
 */

const splits = new WeakMap<Element, SplitText>();

export function split(el: Element, type: 'chars' | 'words' = 'chars'): Element[] {
  let s = splits.get(el);
  if (!s) {
    s = SplitText.create(el, {
      type: type === 'chars' ? 'words,chars' : 'words',
      mask: 'words',
      wordsClass: 'sw',
      charsClass: 'sc',
      aria: 'auto',
    });
    splits.set(el, s);
  }
  return type === 'chars' ? s.chars : s.words;
}

export function revertSplits(els: Element[]) {
  els.forEach((el) => {
    splits.get(el)?.revert();
    splits.delete(el);
  });
}

type RevealOpts = {
  dur?: number;
  each?: number;
  type?: 'chars' | 'words';
  from?: 'start' | 'center' | 'end';
};

/** Masked rise with a slight rotational settle — enters from below the baseline. */
export function revealIn(tl: gsap.core.Timeline, el: Element | null, at: number, o: RevealOpts = {}) {
  if (!el) return;
  const parts = split(el, o.type ?? 'chars');
  const rm = runtime.reducedMotion;
  tl.set(el, { autoAlpha: 1 }, at);
  tl.fromTo(
    parts,
    rm ? { opacity: 0 } : { yPercent: 115, rotate: 7, opacity: 0 },
    {
      yPercent: 0,
      rotate: 0,
      opacity: 1,
      duration: o.dur ?? 26,
      ease: 'expo.out',
      stagger: { each: o.each ?? (o.type === 'words' ? 0.9 : 0.6), from: o.from ?? 'start' },
      immediateRender: true,
    },
    at,
  );
}

/** Exit: lifts out through the top of the mask, then hides the block. */
export function revealOut(tl: gsap.core.Timeline, el: Element | null, at: number, o: RevealOpts = {}) {
  if (!el) return;
  const parts = split(el, o.type ?? 'chars');
  const rm = runtime.reducedMotion;
  const dur = o.dur ?? 18;
  const each = o.each ?? (o.type === 'words' ? 0.5 : 0.35);
  tl.to(
    parts,
    rm ? { opacity: 0, duration: dur } : { yPercent: -115, rotate: -4, opacity: 0, duration: dur, ease: 'power2.in', stagger: { each, from: o.from ?? 'start' } },
    at,
  );
  tl.set(el, { autoAlpha: 0 }, at + dur + each * parts.length);
}

/** Simple fade/drift for small UI labels and rules. */
export function fadeIn(tl: gsap.core.Timeline, el: Element | Element[] | null, at: number, dur = 16, y = 14) {
  if (!el) return;
  tl.fromTo(el, { autoAlpha: 0, y: runtime.reducedMotion ? 0 : y }, { autoAlpha: 1, y: 0, duration: dur, ease: 'power3.out', immediateRender: true }, at);
}

export function fadeOut(tl: gsap.core.Timeline, el: Element | Element[] | null, at: number, dur = 14, y = -10) {
  if (!el) return;
  tl.to(el, { autoAlpha: 0, y: runtime.reducedMotion ? 0 : y, duration: dur, ease: 'power2.in' }, at);
}
