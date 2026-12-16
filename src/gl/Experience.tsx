import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { shared } from './chromeMaterial';
import { MainSculpture, Gallery } from './Sculptures';
import LiquidField from './LiquidField';
import { stage, pointer, runtime, fx } from '../lib/stage';

const lowPower =
  typeof window !== 'undefined' &&
  (window.matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4);

/** Advances shared uniforms and smooths the pointer. Runs first each frame. */
function Driver() {
  useFrame((_, dt) => {
    const d = Math.min(dt, 1 / 20); // avoid jumps after tab switches
    const speed = runtime.reducedMotion ? 0.2 : 1;
    shared.uTime.value += d * speed;
    const k = 1 - Math.pow(0.0025, d);
    pointer.x += (pointer.tx - pointer.x) * k;
    pointer.y += (pointer.ty - pointer.y) * k;
    fx.press += ((fx.down ? 1 : 0) - fx.press) * (1 - Math.pow(0.02, d));
    fx.kick *= Math.pow(0.18, d);
    fx.spin += fx.spinV * d;
    fx.spinV *= Math.pow(0.12, d);
    shared.uEnv.value = stage.env + fx.press * 0.25;
    shared.uEnvRot.value = stage.envRot + shared.uTime.value * 0.03 + pointer.x * 0.12;
    shared.uExposure.value = stage.exposure;
  }, -2);
  return null;
}

/** Camera choreography: reads the stage, fits to aspect, adds parallax and damping. */
function CameraRig() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const pos = useRef(new THREE.Vector3(stage.camX, stage.camY, stage.camZ));
  const look = useRef(new THREE.Vector3());
  const first = useRef(true);
  const tmp = useRef({ p: new THREE.Vector3(), l: new THREE.Vector3() });

  useFrame((_, dt) => {
    const aspect = size.width / size.height;
    const fit = aspect < 1.25 ? 1 + (1.25 - aspect) * 1.3 : 1;
    const { p, l } = tmp.current;
    l.set(stage.lookX, stage.lookY, stage.lookZ);
    p.set(stage.camX, stage.camY, stage.camZ).sub(l).multiplyScalar(fit).add(l);
    // parallax
    const par = runtime.reducedMotion ? 0.05 : 0.22;
    p.x += pointer.x * par;
    p.y += pointer.y * par * 0.6;

    if (first.current) {
      pos.current.copy(p);
      look.current.copy(l);
      first.current = false;
    }
    const k = 1 - Math.pow(0.0008, Math.min(dt, 0.05));
    pos.current.lerp(p, k);
    look.current.lerp(l, k);
    camera.position.copy(pos.current);
    camera.lookAt(look.current);
    camera.rotateZ(stage.roll);
  }, -1);
  return null;
}

/** Drops pixel ratio when the device can't hold frame rate. */
function AdaptiveDpr({ max }: { max: number }) {
  const setDpr = useThree((s) => s.setDpr);
  const acc = useRef({ t: 0, frames: 0, dpr: max });
  useFrame((_, dt) => {
    const a = acc.current;
    a.t += dt;
    a.frames++;
    if (a.t >= 1.5) {
      const fps = a.frames / a.t;
      if (fps < 48 && a.dpr > 0.85) {
        a.dpr = Math.max(0.85, a.dpr - 0.2);
        setDpr(a.dpr);
      } else if (fps > 58 && a.dpr < max) {
        a.dpr = Math.min(max, a.dpr + 0.1);
        setDpr(a.dpr);
      }
      a.t = 0;
      a.frames = 0;
    }
  });
  return null;
}

function ReadySignal({ onReady }: { onReady: () => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const frames = useRef(0);
  const done = useRef(false);
  useEffect(() => {
    // precompile every program up front so nothing hitches mid-scroll
    const hidden: THREE.Object3D[] = [];
    scene.traverse((o) => {
      if (!o.visible) {
        o.visible = true;
        hidden.push(o);
      }
    });
    gl.compile(scene, camera);
    hidden.forEach((o) => (o.visible = false));
  }, [gl, scene, camera]);
  useFrame(() => {
    if (done.current) return;
    if (++frames.current > 3) {
      done.current = true;
      onReady();
    }
  });
  return null;
}

export default function Experience({ onReady }: { onReady: () => void }) {
  const maxDpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.6);
  const segments = lowPower ? 180 : 280;
  return (
    <Canvas
      className="gl"
      flat
      dpr={maxDpr}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', stencil: false }}
      camera={{ fov: 35, near: 0.1, far: 120, position: [0, 0, 6] }}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
    >
      <Driver />
      <CameraRig />
      <MainSculpture segments={segments} />
      <Gallery segments={Math.round(segments * 0.7)} />
      <LiquidField lowPower={lowPower} />
      <AdaptiveDpr max={maxDpr} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  );
}
