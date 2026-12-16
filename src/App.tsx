import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { gsap } from './lib/scroll';
import { startSmoothScroll, lockScroll } from './lib/scroll';
import { installPointer, installViewportUnit } from './lib/env';
import { installInteractions } from './lib/interact';
import { buildChoreography } from './lib/choreography';
import { SECTIONS } from './lib/layout';
import { stage, runtime } from './lib/stage';
import { HeroBack, HeroCopy, DiscoverCopy, InsideCopy, WorldCopy, FinaleCopy, FinaleBack, Credits } from './sections/Scenes';
import Cursor from './ui/Cursor';
import Preloader from './ui/Preloader';
import Nav from './ui/Nav';

const Experience = lazy(() => import('./gl/Experience'));

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export default function App() {
  const [webgl] = useState(hasWebGL);
  const [fonts, setFonts] = useState(false);
  const [glReady, setGlReady] = useState(!webgl);
  const [loaded, setLoaded] = useState(false);
  const [assetPct, setAssetPct] = useState(0);

  // environment plumbing
  useEffect(() => {
    const offVh = installViewportUnit();
    const offPointer = installPointer();
    const offInteract = installInteractions();
    const offScroll = startSmoothScroll();
    lockScroll(true);
    document.fonts.ready.then(() => setFonts(true));
    return () => {
      offVh();
      offPointer();
      offInteract();
      offScroll();
      lockScroll(false);
    };
  }, []);

  // atmosphere layer follows the stage every tick (CSS vars only, no layout)
  useEffect(() => {
    const root = document.documentElement.style;
    let last = '';
    let lastPct = -1;
    const tick = () => {
      const pct = Math.round(runtime.loaded * 100);
      if (pct !== lastPct) {
        lastPct = pct;
        setAssetPct(pct);
      }
      const c = stage.cut;
      const key = `${stage.glow.toFixed(3)}|${stage.glowX.toFixed(2)}|${stage.glowY.toFixed(2)}|${stage.vignette.toFixed(3)}|${c.toFixed(3)}`;
      if (key === last) return;
      last = key;
      root.setProperty('--glow', stage.glow.toFixed(3));
      root.setProperty('--gx', `${stage.glowX.toFixed(2)}%`);
      root.setProperty('--gy', `${stage.glowY.toFixed(2)}%`);
      root.setProperty('--vig', stage.vignette.toFixed(3));
      // the blade: draws top to bottom, then a soft flash as the fruit opens
      const draw = Math.min(1, c / 0.55);
      const fade = c < 0.55 ? 1 : Math.max(0, 1 - (c - 0.55) / 0.45);
      const flash = Math.max(0, 1 - Math.abs(c - 0.52) / 0.2);
      root.setProperty('--blade', draw.toFixed(3));
      root.setProperty('--blade-o', (c > 0 && c < 1 ? fade : 0).toFixed(3));
      root.setProperty('--flash', (flash * flash).toFixed(3));
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  // build the master score once type metrics are final
  useEffect(() => {
    if (!fonts) return;
    return buildChoreography(() => {});
  }, [fonts]);

  // opening: sculpture condenses, the wordmark rises, then scroll is released
  useEffect(() => {
    if (!loaded) return;
    const rm = runtime.reducedMotion;
    const tl = gsap.timeline();
    tl.to(stage, { intro: 1, duration: rm ? 0.8 : 4.5, ease: 'power3.out' }, 0.05);
    tl.set('[data-hero-title]', { autoAlpha: 1 }, 0);
    // if the page is already scrolled (e.g. restored), the score owns the type
    if (window.scrollY < 10) {
      tl.fromTo(
        '[data-hero-title] .sc',
        rm ? { opacity: 0 } : { yPercent: 60, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: rm ? 0.6 : 2.2, ease: 'power3.out', stagger: { each: 0.08, from: 'center' } },
        0.4,
      );
      tl.fromTo('[data-hero-kicker], [data-hero-hint]', { autoAlpha: 0, y: rm ? 0 : 12 }, { autoAlpha: 1, y: 0, duration: 1.3, ease: 'power2.out', stagger: 0.2 }, 1.5);
    }
    tl.call(() => lockScroll(false), [], rm ? 1 : 3);
    // the moment the visitor scrolls, the intro yields to the scroll score
    const yield_ = () => {
      if (window.scrollY > 2 && tl.isActive()) tl.progress(1);
    };
    window.addEventListener('scroll', yield_, { passive: true });
    return () => {
      window.removeEventListener('scroll', yield_);
      tl.kill();
    };
  }, [loaded]);

  const onGLReady = useCallback(() => {
    runtime.ready = true;
    setGlReady(true);
  }, []);
  const onLoaderDone = useCallback(() => setLoaded(true), []);

  const target = webgl ? (fonts ? 8 : 2) + assetPct * 0.84 + (glReady ? 8 : 0) : fonts ? 100 : 40;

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
        <HeroCopy />
        <DiscoverCopy />
        <InsideCopy />
        <WorldCopy />
        <FinaleCopy />
        <Credits />
      </div>

      <div className="blade" aria-hidden>
        <i />
      </div>
      <div className="flash" aria-hidden />

      <Nav show={loaded} />
      <Cursor />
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
