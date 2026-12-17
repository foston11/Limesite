import { Suspense, use, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { loadAssets } from './assets';
import { makeDroplet } from './citrus';
import HeroLime from './HeroLime';
import Halves from './Halves';
import CitrusWorld from './CitrusWorld';
import { Lights, Dust } from './Atmosphere';
import { stage, pointer, runtime, fx } from '../lib/stage';

const streams = loadAssets();

/** Advances shared uniforms and smooths the pointer. Runs first each frame. */
function Driver() {
  useFrame((_, dt) => {
    const d = Math.min(dt, 1 / 20);
    const k = 1 - Math.pow(0.0025, d);
    pointer.x += (pointer.tx - pointer.x) * k;
    pointer.y += (pointer.ty - pointer.y) * k;
    fx.press += ((fx.down ? 1 : 0) - fx.press) * (1 - Math.pow(0.02, d));
    fx.kick *= Math.pow(0.18, d);
    fx.spin += fx.spinV * d;
    fx.spinV *= Math.pow(0.12, d);
  }, -2);
  return null;
}

/** Camera choreography: reads the stage, fits to aspect, adds parallax and damping. */
function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const pos = useRef(new THREE.Vector3(stage.camX, stage.camY, stage.camZ));
  const look = useRef(new THREE.Vector3());
  const first = useRef(true);
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), l: new THREE.Vector3() }), []);

  useFrame((_, dt) => {
    const aspect = size.width / size.height;
    // portrait screens: pull back so the fruit keeps its margins
    const fit = aspect < 1.2 ? Math.pow(1.2 / aspect, 0.8) : 1;
    runtime.fit = fit;
    const { p, l } = tmp;
    l.set(stage.lookX, stage.lookY, stage.lookZ);
    p.set(stage.camX, stage.camY, stage.camZ).sub(l).multiplyScalar(fit).add(l);
    const par = runtime.reducedMotion ? 0.03 : 0.16;
    p.x += pointer.x * par;
    p.y += pointer.y * par * 0.6;

    if (first.current) {
      pos.current.copy(p);
      look.current.copy(l);
      first.current = false;
    }
    const k = 1 - Math.pow(0.002, Math.min(dt, 0.05));
    pos.current.lerp(p, k);
    look.current.lerp(l, k);
    camera.position.copy(pos.current);
    camera.lookAt(look.current);
    camera.rotateZ(stage.roll);
    if (Math.abs(camera.fov - stage.fov) > 0.01) {
      camera.fov = stage.fov;
      camera.updateProjectionMatrix();
    }
  }, -1);
  return null;
}

/**
 * Builds everything the page will ever draw before the preloader lifts: uploads
 * textures, links programs, and draws every hidden object once. GPU drivers
 * create their pipelines on first draw, which otherwise froze scroll for seconds.
 */
function Warm({ onReady }: { onReady: () => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const frames = useRef(0);
  const done = useRef(false);
  useEffect(() => {
    const hidden: THREE.Object3D[] = [];
    const textures = new Set<THREE.Texture>();
    scene.traverse((o) => {
      if (!o.visible) {
        o.visible = true;
        hidden.push(o);
      }
      const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
      if (m && 'map' in m) [m.map, m.normalMap, m.roughnessMap, m.aoMap, m.emissiveMap].forEach((t) => t && textures.add(t));
    });
    textures.forEach((t) => gl.initTexture(t));
    gl.compile(scene, camera);
    gl.render(scene, camera);
    gl.getContext().finish();
    hidden.forEach((o) => (o.visible = false));
  }, [gl, scene, camera]);
  useFrame(() => {
    if (done.current) return;
    if (++frames.current > 4) {
      done.current = true;
      onReady();
    }
  });
  return null;
}

function Scene({ onReady }: { onReady: () => void }) {
  const a = use(streams);
  const droplet = useMemo(() => makeDroplet(), []);
  return (
    <>
      <HeroLime a={a} />
      <Halves a={a} droplet={droplet} />
      <CitrusWorld a={a} />
      <Warm onReady={onReady} />
    </>
  );
}

export default function Experience({ onReady }: { onReady: () => void }) {
  const lowPower = runtime.lowPower;
  // fixed: resizing the canvas mid-scroll stalls the GPU, so pick once
  const maxDpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.5);
  return (
    <Canvas
      className="gl"
      dpr={maxDpr}
      gl={{ antialias: (window.devicePixelRatio || 1) < 1.5, alpha: true, powerPreference: 'high-performance', stencil: false }}
      camera={{ fov: stage.fov, near: 0.05, far: 80, position: [0, 0, stage.camZ] }}
      onCreated={({ gl, scene, camera }) => {
        gl.setClearColor(0x000000, 0);
        if (import.meta.env.DEV) Object.assign(window, { __gl: gl, __scene: scene, __cam: camera });
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.transmissionResolutionScale = lowPower ? 0.5 : 0.75;
      }}
    >
      <Driver />
      <CameraRig />
      <Lights />
      <Dust />
      <Suspense fallback={null}>
        <Scene onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
