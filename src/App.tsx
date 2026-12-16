import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { gsap } from './lib/scroll';
import { startSmoothScroll, lockScroll } from './lib/scroll';
import { installPointer, installViewportUnit } from './lib/env';
import { installInteractions } from './lib/interact';
import { buildChoreography } from './lib/choreography';
import { SECTIONS } from './lib/layout';
import { stage, runtime } from './lib/stage';
import { HeroCopy, DiscoverCopy, InsideCopy, WorldCopy, FinaleCopy, Credits } from './sections/Scenes';
import Preloader from './ui/Preloader';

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

  // loading progress (stops ticking once the loader is gone)
  useEffect(() => {
    if (loaded) return;
    let lastPct = -1;
    const tick = () => {
      const pct = Math.round(runtime.loaded * 100);
      if (pct !== lastPct) {
        lastPct = pct;
        setAssetPct(pct);
      }
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [loaded]);

  // build the master score once type metrics are final
  useEffect(() => {
    if (!fonts) return;
    return buildChoreography(() => {});
  }, [fonts]);

  // opening: the lime condenses out of the dark, then scroll is released
  useEffect(() => {
    if (!loaded) return;
    const rm = runtime.reducedMotion;
    const tl = gsap.timeline();
    tl.to(stage, { intro: 1, duration: rm ? 0.8 : 3.6, ease: 'power3.out' }, 0.05);
    tl.call(() => lockScroll(false), [], rm ? 1 : 2.4);
    return () => {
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


      <main className="track">
        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id} aria-label={s.label} style={{ height: `calc(var(--vh) * ${s.vh})` }} />
        ))}
      </main>

      <AnimatePresence>{!loaded && <Preloader key="loader" target={target} onDone={onLoaderDone} />}</AnimatePresence>
    </MotionConfig>
  );
}
