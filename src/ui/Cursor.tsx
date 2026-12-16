import { useEffect, useRef } from 'react';
import { gsap } from '../lib/scroll';
import { fx, runtime } from '../lib/stage';

/** A soft lens that trails the pointer and swells while it is held. Mouse only. */
export default function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (runtime.isTouch) return;
    document.documentElement.classList.add('has-cursor');
    const el = ring.current!;
    const d = dot.current!;
    const p = { x: innerWidth / 2, y: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2 };
    let seen = false;
    const move = (e: PointerEvent) => {
      p.tx = e.clientX;
      p.ty = e.clientY;
      if (!seen) {
        seen = true;
        p.x = p.tx;
        p.y = p.ty;
        gsap.to([el, d], { opacity: 1, duration: 1.2 });
      }
    };
    const tick = () => {
      p.x += (p.tx - p.x) * 0.12;
      p.y += (p.ty - p.y) * 0.12;
      const s = 1 + fx.press * 1.1 + fx.kick * 0.5;
      el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%) scale(${s.toFixed(3)})`;
      el.style.setProperty('--fill', (fx.press * 0.18).toFixed(3));
      d.style.transform = `translate3d(${p.tx}px, ${p.ty}px, 0) translate(-50%, -50%)`;
    };
    window.addEventListener('pointermove', move, { passive: true });
    gsap.ticker.add(tick);
    return () => {
      window.removeEventListener('pointermove', move);
      gsap.ticker.remove(tick);
      document.documentElement.classList.remove('has-cursor');
    };
  }, []);

  return (
    <>
      <div ref={ring} className="cursor-ring" aria-hidden />
      <div ref={dot} className="cursor-dot" aria-hidden />
    </>
  );
}
