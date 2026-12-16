import { gsap } from './scroll';
import { fx, pointer, runtime } from './stage';

/**
 * Direct manipulation, layered on top of the scroll score:
 *  - hold: the chrome softens and swells
 *  - drag (mouse): spin the sculpture with inertia
 *  - click: a shockwave ring on screen and a ripple through the metal
 *  - hover: headline letters drift away from the pointer
 */
export function installInteractions() {
  const rm = runtime.reducedMotion;
  let lastX = 0;

  const shockwave = (x: number, y: number) => {
    const el = document.createElement('div');
    el.className = 'shock';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    document.body.appendChild(el);
    gsap.fromTo(
      el,
      { scale: 0.05, opacity: 0.55 },
      { scale: 1, opacity: 0, duration: 2.6, ease: 'power3.out', onComplete: () => el.remove() },
    );
  };

  const onDown = (e: PointerEvent) => {
    fx.down = true;
    lastX = e.clientX;
    fx.kick = Math.min(1, fx.kick + 0.9);
    if (!rm) shockwave(e.clientX, e.clientY);
  };
  const onUp = () => {
    fx.down = false;
  };
  const onMove = (e: PointerEvent) => {
    if (!fx.down || e.pointerType !== 'mouse') return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    fx.spinV = Math.max(-6, Math.min(6, fx.spinV + dx * 0.035));
  };

  // headline letters drift away from the pointer (x only; the scroll score owns y/opacity)
  const setters = new WeakMap<Element, (v: number) => void>();
  let raf = 0;
  let mx = 0;
  let my = 0;
  const repel = () => {
    raf = 0;
    document.querySelectorAll('.sc').forEach((c) => {
      const r = c.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      let set = setters.get(c);
      if (!set) {
        set = gsap.quickTo(c, 'x', { duration: 1.4, ease: 'power3.out' }) as (v: number) => void;
        setters.set(c, set);
      }
      const dx = r.left + r.width / 2 - mx;
      const dy = r.top + r.height / 2 - my;
      const d = Math.hypot(dx, dy);
      const reach = 220;
      set(d < reach ? Math.sign(dx || 1) * (1 - d / reach) * 34 : 0);
    });
  };
  const onHover = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || rm) return;
    mx = e.clientX;
    my = e.clientY;
    if (!raf) raf = requestAnimationFrame(repel);
  };

  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  window.addEventListener('pointercancel', onUp, { passive: true });
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointermove', onHover, { passive: true });
  return () => {
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointermove', onHover);
    cancelAnimationFrame(raf);
    void pointer;
  };
}
