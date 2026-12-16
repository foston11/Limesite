import { runtime, pointer } from './stage';

export function detectEnvironment() {
  const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
  runtime.reducedMotion = rm.matches;
  runtime.isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  runtime.lowPower =
    window.matchMedia('(pointer: coarse)').matches ||
    (navigator.hardwareConcurrency ?? 8) <= 4 ||
    Math.min(window.innerWidth, window.innerHeight) < 600;
  rm.addEventListener?.('change', (e) => {
    runtime.reducedMotion = e.matches;
  });
}

/** Locks a stable viewport unit so mobile toolbar show/hide doesn't jitter layout. */
export function installViewportUnit() {
  let lastW = 0;
  const set = (force = false) => {
    const w = window.innerWidth;
    if (!force && w === lastW) return; // ignore height-only (toolbar) resizes
    lastW = w;
    document.documentElement.style.setProperty('--vh', `${window.innerHeight * 0.01}px`);
  };
  set(true);
  const onResize = () => set();
  const onOrient = () => setTimeout(() => set(true), 250);
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onOrient);
  return () => {
    window.removeEventListener('resize', onResize);
    window.removeEventListener('orientationchange', onOrient);
  };
}

/** Tracks pointer (mouse or touch drag) into normalized coords; smoothing happens in the frame loop. */
export function installPointer() {
  const onMove = (e: PointerEvent) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = -((e.clientY / window.innerHeight) * 2 - 1);
  };
  const onLeave = () => {
    pointer.tx = 0;
    pointer.ty = 0;
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onMove, { passive: true });
  document.addEventListener('pointerleave', onLeave);
  return () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerdown', onMove);
    document.removeEventListener('pointerleave', onLeave);
  };
}
