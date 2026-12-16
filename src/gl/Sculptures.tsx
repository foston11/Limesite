import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { createChromeMaterial, type ChromeParams } from './chromeMaterial';
import { stage, pointer, fx } from '../lib/stage';
import { GALLERY_X } from '../lib/layout';

/* ---------------------------------------------------------------- */
/* The protagonist: hero sculpture that returns as the finale sphere */
/* ---------------------------------------------------------------- */

export function MainSculpture({ segments }: { segments: number }) {
  const mesh = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1, segments, segments), [segments]);
  const material = useMemo(() => createChromeMaterial({ noiseAmp: 0.16, noiseFreq: 1.15, iri: 1 }), []);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((state) => {
    const m = mesh.current;
    if (!m) return;
    const u = material.uniforms;
    u.uMorph.value = stage.morph;
    u.uTwist.value = stage.twist;
    u.uNoiseAmp.value = stage.noiseAmp + fx.press * 0.07 + fx.kick * 0.2;
    u.uNoiseFreq.value = stage.noiseFreq;
    u.uRipple.value = stage.ripple + fx.kick * 1.4;
    u.uRibs.value = stage.ribs;
    u.uStretch.value = stage.stretch;

    const s = stage.mainScale * stage.intro * (1 - fx.press * 0.04 + fx.kick * 0.05);
    m.visible = s > 0.002;
    m.scale.setScalar(Math.max(s, 0.0001));
    m.position.set(stage.mainX, stage.mainY + Math.sin(state.clock.elapsedTime * 0.5) * 0.04, stage.mainZ);
    // slow living rotation plus a gentle lean toward the pointer
    const t = state.clock.elapsedTime;
    m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, stage.mainRotX + pointer.y * -0.18, 0.06);
    m.rotation.y = t * 0.08 + pointer.x * 0.25 + fx.spin;
    m.rotation.z = Math.sin(t * 0.21) * 0.06;
  });

  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} />;
}

/* ---------------------------------------------------------------- */
/* Scene 04: the exhibition                                          */
/* ---------------------------------------------------------------- */

type Piece = {
  params: ChromeParams;
  geometry: 'param' | 'knot';
  scale: number;
  spin: [number, number, number];
  tilt: number;
};

const PIECES: Piece[] = [
  // I. Halo
  { params: { morph: 1, twist: 1.5, noiseAmp: 0.05, noiseFreq: 1.0, seed: 2 }, geometry: 'param', scale: 1.05, spin: [0.05, 0.16, 0.0], tilt: 0.9 },
  // II. Bloom
  { params: { ribs: 1.7, noiseAmp: 0.05, noiseFreq: 0.9, stretch: 1.08, seed: 7 }, geometry: 'param', scale: 0.95, spin: [0.0, 0.12, 0.03], tilt: 0.2 },
  // III. Drift
  { params: { morph: 0.42, twist: 0.9, noiseAmp: 0.2, noiseFreq: 1.05, stretch: 1.3, noiseSpeed: 0.3, seed: 13 }, geometry: 'param', scale: 0.95, spin: [0.04, -0.1, 0.02], tilt: -0.4 },
  // IV. Knot
  { params: { parametric: false, noiseAmp: 0.03, noiseFreq: 1.2, seed: 21 }, geometry: 'knot', scale: 1.0, spin: [0.07, 0.11, 0.0], tilt: 0.3 },
];

function Piece({ index, piece, segments }: { index: number; piece: Piece; segments: number }) {
  const mesh = useRef<THREE.Mesh>(null);
  const aspect = useThree((s) => s.size.width / s.size.height);
  const geometry = useMemo(
    () =>
      piece.geometry === 'knot'
        ? new THREE.TorusKnotGeometry(0.6, 0.2, Math.round(segments * 1.4), Math.round(segments / 5), 2, 3)
        : new THREE.PlaneGeometry(1, 1, segments, segments),
    [piece.geometry, segments],
  );
  const material = useMemo(() => createChromeMaterial(piece.params), [piece.params]);
  const rot = useRef(new THREE.Euler());

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((state, dt) => {
    const m = mesh.current;
    if (!m) return;
    const baseX = GALLERY_X[index];
    const narrow = aspect < 0.9;
    const side = index % 2 === 0 ? 1 : -1;
    const offX = narrow ? 0 : side * Math.min(1.25, 0.55 * aspect);
    const offY = narrow ? 0.62 : 0;

    // visibility: only near the camera's position in the gallery
    const dist = Math.abs(stage.camX - baseX);
    const near = THREE.MathUtils.clamp(1.6 - dist / 3.2, 0, 1);
    const vis = stage.gallery * THREE.MathUtils.smoothstep(near, 0, 1);
    m.visible = vis > 0.002;
    if (!m.visible) return;

    const t = state.clock.elapsedTime;
    m.position.set(baseX + offX + pointer.x * 0.08, offY + Math.sin(t * 0.6 + index) * 0.06 + pointer.y * 0.05, 0);
    m.scale.setScalar(piece.scale * (0.55 + 0.45 * vis) * (1 + fx.kick * 0.07 - fx.press * 0.03));
    const mat = m.material as THREE.ShaderMaterial;
    mat.uniforms.uNoiseAmp.value = (piece.params.noiseAmp ?? 0.15) + fx.press * 0.06 + fx.kick * 0.16;

    rot.current.x += piece.spin[0] * dt;
    rot.current.y += piece.spin[1] * dt;
    rot.current.z += piece.spin[2] * dt;
    const k = 1 - Math.pow(0.001, dt);
    m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, piece.tilt + rot.current.x - pointer.y * 0.45, k);
    m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, rot.current.y + pointer.x * 0.6 + fx.spin, k);
    m.rotation.z = rot.current.z;
  });

  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} />;
}

export function Gallery({ segments }: { segments: number }) {
  return (
    <group>
      {PIECES.map((p, i) => (
        <Piece key={i} index={i} piece={p} segments={segments} />
      ))}
    </group>
  );
}
