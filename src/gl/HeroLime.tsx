import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import type { HeroAssets } from './assets';
import { makeCitrus } from './citrus';
import { stage, fx, runtime, pointer } from '../lib/stage';

/** Water beads resting on the peel: sampled on the real scan surface, flattened along the normal. */
function useSurfaceBeads(geometry: THREE.BufferGeometry, count: number) {
  return useMemo(() => {
    const sampler = new MeshSurfaceSampler(new THREE.Mesh(geometry)).build();
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const z = new THREE.Vector3(0, 0, 1);
    const mats: THREE.Matrix4[] = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < count; i++) {
      sampler.sample(p, n);
      // bias toward the upper side, where water would sit
      if (n.y < -0.35 && rnd() < 0.7) {
        i--;
        continue;
      }
      const r = 0.012 + Math.pow(rnd(), 3.2) * 0.07;
      q.setFromUnitVectors(z, n);
      const s = new THREE.Vector3(r * (0.9 + rnd() * 0.35), r * (0.9 + rnd() * 0.3), r * 0.42);
      mats.push(new THREE.Matrix4().compose(p.clone().addScaledVector(n, r * 0.12), q.clone(), s));
    }
    return mats;
  }, [geometry, count]);
}

export default function HeroLime({ a, droplet }: { a: HeroAssets; droplet: THREE.Material }) {
  const group = useRef<THREE.Group>(null);
  const beads = useRef<THREE.InstancedMesh>(null);
  const material = useMemo(() => makeCitrus(a.lime.material, { pores: 0.0019, poreFreq: 62, clearcoat: 0.38, clearcoatRoughness: 0.42 }), [a]);
  const count = runtime.lowPower ? 70 : 140;
  const mats = useSurfaceBeads(a.lime.geometry, count);
  const sphere = useMemo(() => new THREE.SphereGeometry(1, 12, 8), []);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), s: new THREE.Matrix4() }), []);
  const lastWet = useRef(-1);
  const idle = useRef(0);

  useFrame((_, dt) => {
    const g = group.current!;
    const d = Math.min(dt, 1 / 20);
    idle.current += d * (runtime.reducedMotion ? 0.03 : 0.12);
    const pres = stage.hero * stage.intro;
    g.visible = pres > 0.002;
    if (!g.visible) return;
    const s = stage.heroScale * (0.86 + 0.14 * pres) * pres * (1 + fx.press * 0.04);
    g.scale.setScalar(s);
    g.position.set(stage.heroX, stage.heroY + Math.sin(idle.current * 2.1) * 0.035, stage.heroZ);
    g.rotation.set(
      stage.heroTilt + pointer.y * 0.12 + Math.sin(idle.current * 1.3) * 0.04,
      idle.current + stage.heroSpin + fx.spin + pointer.x * 0.25,
      -0.12 + Math.sin(idle.current * 0.9) * 0.03,
    );

    // beads grow in / out from their contact point
    const wet = Math.round(stage.wet * 200) / 200;
    if (wet !== lastWet.current && beads.current) {
      lastWet.current = wet;
      const b = beads.current;
      b.visible = wet > 0.005;
      for (let i = 0; i < mats.length; i++) {
        const on = THREE.MathUtils.clamp(wet * 1.6 - (i / mats.length) * 0.6, 0, 1);
        tmp.s.makeScale(on, on, on);
        tmp.m.copy(mats[i]).multiply(tmp.s);
        b.setMatrixAt(i, tmp.m);
      }
      b.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={group}>
      <mesh geometry={a.lime.geometry} material={material} />
      <instancedMesh ref={beads} args={[sphere, droplet, mats.length]} frustumCulled={false} />
    </group>
  );
}
