import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { Assets } from './assets';
import { makeCitrus } from './citrus';
import { stage, fx, runtime, pointer } from '../lib/stage';

const mix = THREE.MathUtils.lerp;

/** The cut: two real scanned halves part, and the macro half turns its pulp to the lens. */
export default function Halves({ a, droplet }: { a: Assets; droplet: THREE.Material }) {
  const root = useRef<THREE.Group>(null);
  const A = useRef<THREE.Mesh>(null);
  const B = useRef<THREE.Mesh>(null);
  const matA = useMemo(() => makeCitrus(a.halfA.material, { pulp: true, pores: 0.0035, poreFreq: 34, clearcoat: 0.75, clearcoatRoughness: 0.18 }), [a]);
  const matB = useMemo(() => makeCitrus(a.halfB.material, { pulp: true, pores: 0.003, poreFreq: 34, clearcoat: 0.75, clearcoatRoughness: 0.18 }), [a]);
  const t = useRef(0);

  useFrame((_, dt) => {
    const r = root.current!;
    const pres = stage.halves;
    r.visible = pres > 0.002;
    if (!r.visible) return;
    t.current += Math.min(dt, 1 / 20) * (runtime.reducedMotion ? 0.1 : 1);
    const { split, face } = stage;
    r.scale.setScalar(pres * (1 + fx.press * 0.03));
    r.rotation.set(
      mix(stage.heroTilt, 0.04, face) + pointer.y * 0.05,
      pointer.x * 0.08 + Math.sin(t.current * 0.21) * 0.05 * face,
      mix(-0.12, 0, face),
    );

    const a = A.current!;
    a.position.set(-0.85 * split * (1 - face), 0, 0);
    a.rotation.set(0, mix(Math.PI / 2 - 0.5 * split, 0, face), Math.sin(t.current * 0.17) * 0.06 * face + fx.spin * 0.3);

    const b = B.current!;
    b.visible = face < 0.995;
    b.position.set(0.85 * split + 3.4 * face, -0.4 * face, -2.8 * face);
    b.rotation.set(0.2 * face, mix(-Math.PI / 2 + 0.5 * split, -0.95, face), 0.3 * face);
  });

  return (
    <group ref={root}>
      <mesh ref={A} geometry={a.halfA.geometry} material={matA} />
      <mesh ref={B} geometry={a.halfB.geometry} material={matB} />
      <Juice droplet={droplet} />
    </group>
  );
}

/** Juice beads drifting in front of the pulp, a few clinging to the cut face. */
function Juice({ droplet }: { droplet: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = runtime.lowPower ? 34 : 72;
  const seeds = useMemo(() => {
    let s = 11;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: count }, (_, i) => {
      const cling = i < count * 0.35;
      const ang = rnd() * Math.PI * 2;
      const rad = Math.sqrt(rnd()) * (cling ? 0.92 : 1.9);
      return {
        cling,
        x: Math.cos(ang) * rad,
        y: Math.sin(ang) * rad * 0.75,
        z: cling ? 0.006 : 0.12 + rnd() * 1.0,
        r: cling ? 0.012 + Math.pow(rnd(), 2.5) * 0.045 : 0.01 + Math.pow(rnd(), 3) * 0.06,
        ph: rnd() * 100,
        sp: 0.15 + rnd() * 0.35,
      };
    });
  }, [count]);
  const sphere = useMemo(() => new THREE.SphereGeometry(1, 24, 16), []);
  const o = useMemo(() => new THREE.Object3D(), []);
  const t = useRef(0);

  useFrame((_, dt) => {
    const m = ref.current!;
    const j = stage.juice;
    m.visible = j > 0.003;
    if (!m.visible) return;
    t.current += Math.min(dt, 1 / 20) * (runtime.reducedMotion ? 0.1 : 1);
    const burst = fx.kick;
    seeds.forEach((s, i) => {
      const tt = t.current * s.sp + s.ph;
      const on = THREE.MathUtils.clamp(j * 1.5 - (i / count) * 0.5, 0, 1);
      if (s.cling) {
        o.position.set(s.x, s.y, s.z);
        o.scale.set(s.r * on, s.r * on * 1.08, s.r * on * 0.38);
        o.rotation.set(0, 0, 0);
      } else {
        const rise = ((tt * 0.12) % 1) * 0.35;
        o.position.set(
          s.x * (1 + burst * 0.35) + Math.sin(tt * 0.7) * 0.06,
          s.y * (1 + burst * 0.35) + Math.cos(tt * 0.5) * 0.05 + rise - 0.17,
          s.z + burst * 0.25,
        );
        const wob = 1 + Math.sin(tt * 3.1) * 0.06;
        o.scale.set(s.r * on * wob, (s.r * on) / wob, s.r * on);
        o.rotation.set(tt * 0.3, tt * 0.2, 0);
      }
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={ref} args={[sphere, droplet, count]} frustumCulled={false} />;
}
