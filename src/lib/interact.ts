import { fx } from './stage';

/**
 * Direct manipulation on top of the scroll score:
 *  - press: the fruit swells and the grove scatters
 *  - drag (mouse): spins the lime with inertia
 */
export function installInteractions() {
  let lastX = 0;

  const onDown = (e: PointerEvent) => {
    fx.down = true;
    lastX = e.clientX;
    fx.kick = Math.min(1, fx.kick + 0.9);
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

  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  window.addEventListener('pointercancel', onUp, { passive: true });
  window.addEventListener('pointermove', onMove, { passive: true });
  return () => {
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    window.removeEventListener('pointermove', onMove);
  };
}
