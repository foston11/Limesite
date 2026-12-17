import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { HeroAssets } from './assets';
import { makeCitrus } from './citrus';
import { stage, fx, runtime, pointer } from '../lib/stage';

/** The whole lime: a real scan, turning slowly, steered by the scroll score and the pointer. */
export default function HeroLime({ a }: { a: HeroAssets }) {
  const group = useRef<THREE.Group>(null);
  const material = useMemo(() => makeCitrus(a.lime.material, { clearcoat: 0.28, clearcoatRoughness: 0.32, coatPits: true, normalScale: 1.1, sheen: 0.3, sheenColor: '#d8f08a', tint: '#f6ffd8', sss: 0.07 }), [a]);
  const idle = useRef(0);

  useFrame((_, dt) => {
    const g = group.current!;
    const d = Math.min(dt, 1 / 20);
    idle.current += d * (runtime.reducedMotion ? 0.03 : 0.12);
    const pres = stage.hero * stage.intro;
    const rot = runtime.heroRot;
    rot.x = stage.heroTilt + pointer.y * 0.12 + Math.sin(idle.current * 1.3) * 0.04;
    rot.y = idle.current + stage.heroSpin + fx.spin + pointer.x * 0.25;
    rot.z = -0.12 + Math.sin(idle.current * 0.9) * 0.03;
    g.visible = pres > 0.002;
    if (!g.visible) return;
    const s = stage.heroScale * (0.86 + 0.14 * pres) * pres * (1 + fx.press * 0.04);
    g.scale.setScalar(s);
    g.position.set(stage.heroX, stage.heroY + Math.sin(idle.current * 2.1) * 0.035, stage.heroZ);
    g.rotation.set(rot.x, rot.y, rot.z);
  });

  return (
    <group ref={group}>
      <mesh geometry={a.lime.geometry} material={material} />
    </group>
  );
}
