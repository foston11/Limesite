import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { gsap } from './lib/scroll';
import { startSmoothScroll, lockScroll, scrollToPx } from './lib/scroll';
import { installPointer, installViewportUnit } from './lib/env';
import { buildChoreography } from './lib/choreography';
import { SECTIONS, type SectionId, SCROLL_VH } from './lib/layout';
import { stage, runtime } from './lib/stage';
import { HeroBack, MaterialCopy, LiquidCopy, SculpturesCopy, FinaleCopy, FinaleBack } from './sections/Scenes';
import Nav from './ui/Nav';
import Preloader from './ui/Preloader';

const Experience = lazy(() => import('./gl/Experience'));

/** Where each nav destination lands on the score (vh of scroll). */
const ANCHOR: Record<SectionId, number> = { hero: 0, material: 175, liquid: 420, sculptures: 740, finale: SCROLL_VH };
const ACTIVE_FROM: [SectionId, number][] = [
  ['finale', 1150],
  ['sculptures', 680],
  ['liquid', 340],
  ['material', 90],
  ['hero', 0],
];

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function vhPx() {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--vh'));
  return Number.isFinite(v) && v > 0 ? v : window.innerHeight / 100;
}

export default function App() {
  const [webgl] = useState(hasWebGL);
  const [fonts, setFonts] = useState(false);
  const [glReady, setGlReady] = useState(!webgl);
  const [loaded, setLoaded] = useState(false);
  const [active, setActive] = useState<SectionId>('hero');
  const activeRef = useRef<SectionId>('hero');

  // environment plumbing
  useEffect(() => {
    const offVh = installViewportUnit();
    const offPointer = installPointer();
    const offScroll = startSmoothScroll();
    lockScroll(true);
    document.fonts.ready.then(() => setFonts(true));
    return () => {
      offVh();
      offPointer();
      offScroll();
      lockScroll(false);
    };
  }, []);

  // atmosphere layer follows the stage every tick (CSS vars only, no layout)
  useEffect(() => {
    const root = document.documentElement.style;
    let last = '';
    const tick = () => {
      const key = `${stage.glow.toFixed(3)}|${stage.glowX.toFixed(2)}|${stage.glowY.toFixed(2)}|${stage.vignette.toFixed(3)}`;
      if (key === last) return;
      last = key;
      root.setProperty('--glow', stage.glow.toFixed(3));
      root.setProperty('--gx', `${stage.glowX.toFixed(2)}%`);
      root.setProperty('--gy', `${stage.glowY.toFixed(2)}%`);
      root.setProperty('--vig', stage.vignette.toFixed(3));
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  // build the master score once type metrics are final
  useEffect(() => {
    if (!fonts) return;
    return buildChoreography((vh) => {
      const next = ACTIVE_FROM.find(([, from]) => vh >= from)![0];
      if (next !== activeRef.current) {
        activeRef.current = next;
        setActive(next);
      }
    });
  }, [fonts]);

  // opening: sculpture condenses, the wordmark rises, then scroll is released
  useEffect(() => {
    if (!loaded) return;
    const rm = runtime.reducedMotion;
    const tl = gsap.timeline();
    tl.to(stage, { intro: 1, duration: rm ? 0.8 : 4.5, ease: 'power3.out' }, 0.05);
    tl.set('[data-hero-title]', { autoAlpha: 1 }, 0);
    tl.fromTo(
      '[data-hero-title] .sc',
      rm ? { opacity: 0 } : { yPercent: 60, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: rm ? 0.6 : 2.8, ease: 'power3.out', stagger: { each: 0.14, from: 'center' } },
      0.4,
    );
    tl.call(() => lockScroll(false), [], 2.2);
    return () => {
      tl.kill();
    };
  }, [loaded]);

  const onGLReady = useCallback(() => {
    runtime.ready = true;
    setGlReady(true);
  }, []);
  const onLoaderDone = useCallback(() => setLoaded(true), []);

  const go = useCallback((id: SectionId) => scrollToPx(ANCHOR[id] * vhPx()), []);

  const target = (fonts ? 45 : 15) + (glReady ? 55 : 0);

  return (
    <MotionConfig reducedMotion="user">
      <div className="atmos" aria-hidden />
      <div className="backtype" aria-hidden={false}>
        <HeroBack />
        <FinaleBack />
      </div>

      {webgl && (
        <Suspense fallback={null}>
          <Experience onReady={onGLReady} />
        </Suspense>
      )}

      <div className="copy">
        <MaterialCopy />
        <LiquidCopy />
        <SculpturesCopy />
        <FinaleCopy />
      </div>

      <Nav active={active} onGo={go} visible={loaded} />
      <div className="grain" aria-hidden />

      <main className="track">
        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id} aria-label={s.label} style={{ height: `calc(var(--vh) * ${s.vh})` }} />
        ))}
      </main>

      <AnimatePresence>{!loaded && <Preloader key="loader" target={target} onDone={onLoaderDone} />}</AnimatePresence>
    </MotionConfig>
  );
}
