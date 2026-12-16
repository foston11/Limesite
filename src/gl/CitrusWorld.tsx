import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import type { Assets, Part } from './assets';
import { makeCitrus } from './citrus';
import { stage, fx, runtime, pointer } from '../lib/stage';
import { additive } from './Atmosphere';

type Kind = 'wedge' | 'limeB' | 'limeC' | 'lime' | 'half';
const KINDS: { kind: Kind; w: number; s: [number, number] }[] = [
  { kind: 'wedge', w: 0.36, s: [0.55, 0.9] },
  { kind: 'limeB', w: 0.19, s: [0.55, 0.85] },
  { kind: 'limeC', w: 0.17, s: [0.55, 0.85] },
  { kind: 'lime', w: 0.12, s: [0.6, 0.9] },
  { kind: 'half', w: 0.16, s: [0.55, 0.8] },
];

type Item = {
  kind: Kind;
  slot: number;
  base: THREE.Vector3;
  scale: number;
  axis: THREE.Vector3;
  spin: number;
  rot0: THREE.Euler;
  ph: number;
  stagger: number;
  ring: { a: number; r: number; y: number; s: number };
  disp: THREE.Vector3;
  kickSpin: number;
};

const ease = (x: number) => x * x * (3 - 2 * x);

/**
 * SCENE 04: a field of real scanned limes, halves and wedges suspended in green
 * haze. The camera flies through it; the pointer pushes fruit aside. In the
 * finale the whole field gathers into a slow halo around the lime.
 */
export default function CitrusWorld({ a }: { a: Assets }) {
  const camera = useThree((s) => s.camera);
  const N = runtime.lowPower ? 30 : 56;

  const mats = useMemo(
    () => ({
      wedge: makeCitrus(a.wedge.material, { plain: true, clearcoat: 0.5, clearcoatRoughness: 0.2 }),
      limeB: makeCitrus(a.limeB.material, { plain: true, clearcoat: 0.25 }),
      limeC: makeCitrus(a.limeC.material, { plain: true, clearcoat: 0.25 }),
      lime: makeCitrus(a.lime.material, { plain: true, clearcoat: 0.25 }),
      half: makeCitrus(a.halfB.material, { plain: true, clearcoat: 0.4, clearcoatRoughness: 0.2 }),
    }),
    [a],
  );
  const geos: Record<Kind, Part['geometry']> = {
    wedge: a.wedge.geometry,
    limeB: a.limeB.geometry,
    limeC: a.limeC.geometry,
    lime: a.lime.geometry,
    half: a.halfB.geometry,
  };

  const { items, counts } = useMemo(() => {
    let sd = 1234;
    const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const counts: Record<Kind, number> = { wedge: 0, limeB: 0, limeC: 0, lime: 0, half: 0 };
    const items: Item[] = [];
    for (let i = 0; i < N; i++) {
      let pick = rnd();
      let k = KINDS[0];
      for (const c of KINDS) {
        if ((pick -= c.w) <= 0) {
          k = c;
          break;
        }
      }
      // keep a clear tube around the camera path
      const ang = rnd() * Math.PI * 2;
      const rad = 1.9 + Math.pow(rnd(), 0.8) * 7.5;
      const z = 3.5 - (i / N) * 34 + (rnd() - 0.5) * 2.5;
      items.push({
        kind: k.kind,
        slot: counts[k.kind]++,
        base: new THREE.Vector3(Math.cos(ang) * rad * 1.25, Math.sin(ang) * rad * 0.7, z),
        scale: k.s[0] + rnd() * (k.s[1] - k.s[0]),
        axis: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(),
        spin: (0.08 + rnd() * 0.22) * (rnd() < 0.5 ? -1 : 1),
        rot0: new THREE.Euler(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28),
        ph: rnd() * 100,
        stagger: rnd(),
        ring: { a: (i / N) * Math.PI * 2 + rnd() * 0.15, r: 2.2 + Math.pow(rnd(), 1.5) * 1.7, y: (rnd() - 0.5) * 0.45, s: 0.13 + rnd() * 0.13 },
        disp: new THREE.Vector3(),
        kickSpin: 0,
      });
    }
    return { items, counts };
  }, [N]);

  const refs = useRef<Partial<Record<Kind, THREE.InstancedMesh>>>({});
  const tmp = useMemo(
    () => ({
      o: new THREE.Object3D(),
      p: new THREE.Vector3(),
      ring: new THREE.Vector3(),
      ndc: new THREE.Vector3(),
      right: new THREE.Vector3(),
      up: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      q2: new THREE.Quaternion(),
      tilt: new THREE.Euler(0.36, 0, -0.14),
    }),
    [],
  );
  const t = useRef(0);
  const group = useRef<THREE.Group>(null);

  useFrame((state, dt) => {
    const W = stage.world;
    const C = stage.converge;
    const vis = W > 0.002 || C > 0.002;
    group.current!.visible = vis;
    if (!vis) return;
    const d = Math.min(dt, 1 / 20);
    t.current += d * (runtime.reducedMotion ? 0.12 : 1);
    const { o, p, ring, ndc, right, up, q, q2, tilt } = tmp;
    camera.matrixWorld.extractBasis(right, up, ndc);
    const aspect = state.size.width / state.size.height;
    const focus = p.set(stage.heroX, stage.heroY, stage.heroZ);
    const tiltQ = q2.setFromEuler(tilt);

    for (const it of items) {
      const tt = t.current + it.ph;
      // presence (stagger along depth so the field blooms outward)
      const on = ease(THREE.MathUtils.clamp(W * 1.8 - it.stagger * 0.8, 0, 1));
      const cv = ease(THREE.MathUtils.clamp(C * 1.7 - it.stagger * 0.7, 0, 1));

      // drift
      o.position.set(
        it.base.x + Math.sin(tt * 0.31) * 0.35,
        it.base.y + Math.sin(tt * 0.23 + 1.7) * 0.45,
        it.base.z + stage.flowZ + Math.cos(tt * 0.19) * 0.3,
      );

      // pointer: push fruit away from the cursor in screen space
      ndc.copy(o.position).project(camera);
      // (hover on desktop; a tap anywhere sends a wider shock through the field)
      const hover = runtime.isTouch ? 0 : 1;
      if (ndc.z < 1 && (hover || fx.kick > 0.02)) {
        const dx = (ndc.x - pointer.tx) * aspect;
        const dy = ndc.y - pointer.ty;
        const dist = Math.hypot(dx, dy);
        const reach = 0.42 + fx.kick * 0.5;
        if (dist < reach) {
          const f = Math.pow(1 - dist / reach, 2) * (1.6 * hover + fx.kick * 4) * on;
          const nx = dx / (dist || 1);
          const ny = dy / (dist || 1);
          it.disp.addScaledVector(right, nx * f * d * 6);
          it.disp.addScaledVector(up, ny * f * d * 6);
          it.kickSpin += f * d * 5;
        }
      }
      it.disp.multiplyScalar(Math.pow(0.35, d));
      it.kickSpin *= Math.pow(0.4, d);
      o.position.add(it.disp);

      // finale halo around the lime
      if (cv > 0) {
        const ang = it.ring.a + t.current * 0.07;
        ring.set(Math.cos(ang) * it.ring.r, it.ring.y, Math.sin(ang) * it.ring.r).applyQuaternion(tiltQ).add(focus);
        o.position.lerp(ring, cv);
      }

      // tumble
      q.setFromAxisAngle(it.axis, tt * it.spin + it.kickSpin * 2 + fx.spin * 0.2);
      o.quaternion.setFromEuler(it.rot0).premultiply(q);
      const s = THREE.MathUtils.lerp(it.scale, it.ring.s, cv) * Math.max(on, cv);
      o.scale.setScalar(Math.max(s, 1e-5));
      o.updateMatrix();
      refs.current[it.kind]!.setMatrixAt(it.slot, o.matrix);
    }
    for (const k of Object.keys(refs.current) as Kind[]) refs.current[k]!.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={group}>
      {(Object.keys(counts) as Kind[])
        .filter((k) => counts[k] > 0)
        .map((k) => (
          <instancedMesh
            key={k}
            ref={(m) => {
              if (m) refs.current[k] = m;
            }}
            args={[geos[k], mats[k], counts[k]]}
            frustumCulled={false}
          />
        ))}
      <Shafts />
    </group>
  );
}

/** A few soft, slowly breathing light shafts falling through the haze. */
function Shafts() {
  const group = useRef<THREE.Group>(null);
  const mat = useMemo(
    () =>
      additive(new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uTime: { value: 0 }, uAmt: { value: 0 } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          uniform float uTime;
          uniform float uAmt;
          void main(){
            float x = abs(vUv.x - 0.5) * 2.0;
            float core = pow(1.0 - smoothstep(0.0, 1.0, x), 2.2);
            float fall = smoothstep(0.0, 0.85, vUv.y) * (1.0 - smoothstep(0.75, 1.0, vUv.y) * 0.4);
            float flick = 0.75 + 0.25 * sin(uTime * 0.4 + vUv.y * 3.0);
            vec3 col = mix(vec3(0.55, 0.85, 0.32), vec3(0.92, 1.0, 0.78), vUv.y);
            gl_FragColor = vec4(col * core * fall * flick * uAmt * 0.11, 1.0);
          }`,
      })),
    [],
  );
  const shafts = useMemo(
    () => [
      { p: [-4.5, 2, -10], r: 0.32, w: 3.2, h: 26 },
      { p: [3.5, 2, -16], r: 0.26, w: 2.4, h: 28 },
      { p: [-1, 3, -24], r: 0.38, w: 4.2, h: 30 },
      { p: [6, 2, -6], r: 0.22, w: 1.8, h: 22 },
    ],
    [],
  );
  useFrame((s) => {
    mat.uniforms.uTime.value = s.clock.elapsedTime;
    const amt = Math.max(stage.world, stage.converge * 0.5);
    mat.uniforms.uAmt.value = amt;
    group.current!.visible = amt > 0.01;
  });
  return (
    <group ref={group}>
      {shafts.map((s, i) => (
        <mesh key={i} position={s.p as [number, number, number]} rotation={[0, 0, s.r]} material={mat}>
          <planeGeometry args={[s.w, s.h]} />
        </mesh>
      ))}
    </group>
  );
}
