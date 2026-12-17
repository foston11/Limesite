import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import type { Assets } from './assets';
import { makeCitrus } from './citrus';
import { stage, fx, runtime, pointer } from '../lib/stage';

const mix = THREE.MathUtils.lerp;

const ease = (x: number) => x * x * (3 - 2 * x);
const HALF = 0.8; // scan scale so two halves close into the hero lime (2.0 long, 1.6 across)
const WRAP = (y: number) =>
  ((((y + Math.PI / 2) % Math.PI) + Math.PI) % Math.PI) - Math.PI / 2;

/**
 * The cut. Two mirrored copies of one scanned half close into a whole lime that
 * starts in the hero's exact pose, so the swap is invisible. Then they part
 * along the long axis, each turning its pulp toward the lens, with a mist of
 * juice thrown from the cut plane. Finally one half comes forward for the macro
 * and the other drifts away and thins out.
 */
export default function Halves({
  a,
  droplet,
}: {
  a: Assets;
  droplet: THREE.Material;
}) {
  const outer = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);
  const size = useThree((s) => s.size);
  const A = useRef<THREE.Mesh>(null);
  const B = useRef<THREE.Mesh>(null);
  const mat = useMemo(
    () =>
      makeCitrus(a.halfA.material, {
        glow: true,
        tint: '#c8eb90',
        clearcoat: 0.42,
        clearcoatRoughness: 0.2,
        coatPits: true,
        normalScale: 1.3,
      }),
    [a]
  );
  const t = useRef(0);

  useFrame((_, dt) => {
    const r = root.current!;
    const pres = stage.halves;
    r.visible = pres > 0.002;
    if (!r.visible) return;
    t.current += Math.min(dt, 1 / 20) * (runtime.reducedMotion ? 0.1 : 1);
    const e = ease(stage.split);
    // on portrait screens the halves part vertically so both stay in frame
    outer.current!.rotation.z =
      size.width < size.height ? e * (Math.PI / 2) : 0;
    const face = ease(stage.face);
    mat.emissiveIntensity = stage.pulpGlow * 0.4;

    // the pair starts in the live pose of the whole lime and settles to a calm one
    const hr = runtime.heroRot;
    r.scale.setScalar(pres * (1 + fx.press * 0.03));
    r.rotation.set(
      mix(hr.x, 0.06, e) + pointer.y * 0.05,
      mix(WRAP(hr.y), 0, e) +
        pointer.x * 0.08 +
        Math.sin(t.current * 0.21) * 0.04 * face,
      mix(hr.z, -0.05, e)
    );

    const turn = 0.5 * e * (1 - face);
    const a = A.current!;
    a.position.set(-0.95 * e * (1 - face), 0.04 * e * (1 - face), 0);
    a.rotation.set(
      0,
      mix(Math.PI / 2 - turn, 0, face),
      -0.3 * e * (1 - face) +
        Math.sin(t.current * 0.17) * 0.05 * face +
        fx.spin * 0.3
    );

    const b = B.current!;
    const away = ease(Math.min(1, face * 1.1));
    b.visible = face < 0.999;
    b.position.set(0.95 * e + 5.6 * away, -0.05 * e - 0.3 * away, -1.4 * away);
    b.rotation.set(
      0.25 * away,
      Math.PI / 2 + turn + 0.9 * away,
      0.5 * e + 0.2 * away
    );
    b.scale.setScalar(HALF);
    b.scale.z *= -1;
  });

  return (
    <group ref={outer}>
      <group ref={root}>
        <mesh ref={A} geometry={a.halfA.geometry} material={mat} scale={HALF} />
        <mesh
          ref={B}
          geometry={a.halfA.geometry}
          material={mat}
          scale={[HALF, HALF, -HALF]}
        />
        <Spray droplet={droplet} />
        <Juice droplet={droplet} />
      </group>
    </group>
  );
}

/** A quick mist of juice flung from the cut plane as the halves part. */
function Spray({ droplet }: { droplet: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = runtime.lowPower ? 26 : 56;
  const seeds = useMemo(() => {
    let s = 5;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: count }, () => {
      const ang = rnd() * Math.PI * 2;
      const rad = Math.sqrt(rnd());
      return {
        y: Math.sin(ang) * rad * 0.75,
        z: Math.cos(ang) * rad * 0.75,
        r: 0.012 + Math.pow(rnd(), 2.5) * 0.035,
        v: 0.5 + rnd(),
        side: rnd() < 0.5 ? -1 : 1,
      };
    });
  }, [count]);
  const sphere = useMemo(() => new THREE.SphereGeometry(1, 10, 8), []);
  const o = useMemo(() => new THREE.Object3D(), []);

  useFrame(() => {
    const m = ref.current!;
    const e = stage.split;
    const on = e > 0.002 && e < 0.995 && stage.face < 0.5;
    m.visible = on;
    if (!on) return;
    // bell: strongest right after the cut, gone as the halves settle
    const life = Math.min(1, e * 2.2);
    const fade = 1 - ease(Math.min(1, Math.max(0, (e - 0.35) / 0.65)));
    seeds.forEach((s, i) => {
      const k = life * s.v;
      o.position.set(
        s.side * (0.05 + k * 0.7 * s.v),
        s.y * (0.4 + k * 0.8),
        s.z * (0.4 + k * 0.8)
      );
      const sc = s.r * fade * Math.min(1, life * 3);
      o.scale.set(sc * (1 + k * 0.6), sc, sc);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={ref}
      args={[sphere, droplet, count]}
      frustumCulled={false}
    />
  );
}

/** Juice beads drifting in front of the pulp, a few clinging to the cut face. */
function Juice({ droplet }: { droplet: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = runtime.lowPower ? 22 : 40;
  const seeds = useMemo(() => {
    let s = 11;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: count }, () => {
      const ang = rnd() * Math.PI * 2;
      const rad = Math.sqrt(rnd()) * 1.9;
      return {
        x: Math.cos(ang) * rad,
        y: Math.sin(ang) * rad * 0.75,
        z: 0.12 + rnd() * 1.0,
        r: 0.008 + Math.pow(rnd(), 3) * 0.04,
        ph: rnd() * 100,
        sp: 0.15 + rnd() * 0.35,
      };
    });
  }, [count]);
  const sphere = useMemo(() => new THREE.SphereGeometry(1, 12, 8), []);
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
      const rise = ((tt * 0.12) % 1) * 0.35;
      o.position.set(
        s.x * (1 + burst * 0.35) + Math.sin(tt * 0.7) * 0.06,
        s.y * (1 + burst * 0.35) + Math.cos(tt * 0.5) * 0.05 + rise - 0.17,
        s.z + burst * 0.25
      );
      const wob = 1 + Math.sin(tt * 3.1) * 0.06;
      o.scale.set(s.r * on * wob, (s.r * on) / wob, s.r * on);
      o.rotation.set(tt * 0.3, tt * 0.2, 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={ref}
      args={[sphere, droplet, count]}
      frustumCulled={false}
    />
  );
}
