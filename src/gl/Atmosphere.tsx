import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { stage, runtime } from '../lib/stage';

const COOL = new THREE.Color('#dfe9ff');
const LIME = new THREE.Color('#a6ff4d');

/**
 * Studio lighting: a PMREM'd room for reflections, a warm key that the score
 * swings around the fruit, a rim that cools to lime-green, and a low fill.
 */
/**
 * Additive light that leaves destination alpha alone, so glows add onto the
 * DOM backdrop behind the transparent canvas instead of punching dark holes.
 */
export function additive(m: THREE.ShaderMaterial) {
  m.blending = THREE.CustomBlending;
  m.blendEquation = THREE.AddEquation;
  m.blendSrc = THREE.OneFactor;
  m.blendDst = THREE.OneFactor;
  m.blendSrcAlpha = THREE.ZeroFactor;
  m.blendDstAlpha = THREE.OneFactor;
  m.premultipliedAlpha = false;
  return m;
}

export function Lights() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const key = useRef<THREE.DirectionalLight>(null);
  const rim = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.PointLight>(null);
  const tmp = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.035).texture;
    scene.environment = env;
    scene.environmentRotation.set(0, 0.6, 0);
    scene.fog = new THREE.Fog('#0b1f12', 10, 36);
    return () => {
      env.dispose();
      pm.dispose();
      scene.environment = null;
      scene.fog = null;
    };
  }, [gl, scene]);

  useFrame(() => {
    const k = key.current!;
    const ka = stage.keyAngle;
    const tx = stage.heroX;
    const ty = stage.heroY;
    const tz = stage.heroZ;
    k.position.set(tx + Math.sin(ka) * 6, ty + stage.keyHeight * 6, tz + Math.cos(ka) * 6);
    k.target.position.set(tx, ty, tz);
    k.target.updateMatrixWorld();
    k.intensity = stage.key;
    const r = rim.current!;
    r.position.set(tx - Math.sin(ka) * 4, ty + 2.5, tz - 5);
    r.target.position.set(tx, ty, tz);
    r.target.updateMatrixWorld();
    r.intensity = stage.rim;
    r.color.copy(tmp.copy(COOL).lerp(LIME, stage.rimHue));
    fill.current!.position.set(tx - 3, ty - 2.5, tz + 3);
    scene.environmentIntensity = stage.env;
    const fog = scene.fog as THREE.Fog | null;
    if (fog) {
      fog.near = 10 * runtime.fit;
      fog.far = 36 * runtime.fit;
    }
    gl.toneMappingExposure = stage.exposure;
  });

  return (
    <>
      <directionalLight ref={key} color="#fff3df" />
      <directionalLight ref={rim} />
      <pointLight ref={fill} color="#7fbf4a" intensity={6} distance={14} decay={1.6} />
      <hemisphereLight args={['#eaf6d6', '#06140a', 0.35]} />
    </>
  );
}

/** Floating pollen / mist motes. Additive soft points, drifting with the camera path. */
export function Dust() {
  const count = runtime.lowPower ? 700 : 1700;
  const geo = useMemo(() => {
    let s = 99;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rnd() - 0.5) * 24;
      pos[i * 3 + 1] = (rnd() - 0.5) * 14;
      pos[i * 3 + 2] = 9 - rnd() * 44;
      seed[i * 2] = rnd();
      seed[i * 2 + 1] = 0.35 + Math.pow(rnd(), 3) * 1.6;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 2));
    return g;
  }, [count]);
  const dpr = useThree((s) => s.viewport.dpr);
  const mat = useMemo(
    () =>
      additive(new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uTime: { value: 0 }, uAmt: { value: 1 }, uScale: { value: 1 } },
        vertexShader: /* glsl */ `
          attribute vec2 aSeed;
          uniform float uTime;
          uniform float uScale;
          varying float vA;
          void main(){
            vec3 p = position;
            float t = uTime * (0.05 + aSeed.x * 0.08);
            p.x += sin(t * 6.0 + aSeed.x * 40.0) * 0.5;
            p.y = mod(p.y + uTime * 0.05 * (0.4 + aSeed.x) + 7.0, 14.0) - 7.0 + cos(t * 5.0) * 0.3;
            p.z += sin(t * 4.0 + aSeed.x * 17.0) * 0.4;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            float depth = -mv.z;
            gl_PointSize = aSeed.y * uScale * 34.0 / depth;
            vA = smoothstep(0.35, 2.2, depth) * (1.0 - smoothstep(16.0, 34.0, depth));
            vA *= 0.55 + 0.45 * sin(uTime * (0.6 + aSeed.x) + aSeed.x * 30.0);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uAmt;
          varying float vA;
          void main(){
            vec2 c = gl_PointCoord - 0.5;
            float d = length(c);
            float a = smoothstep(0.5, 0.0, d);
            a = a * a * 0.8 + smoothstep(0.12, 0.0, d) * 0.4;
            gl_FragColor = vec4(vec3(0.84, 1.0, 0.62) * a * vA * uAmt * 0.32, 1.0);
          }`,
      })),
    [],
  );
  useFrame((s) => {
    mat.uniforms.uTime.value = s.clock.elapsedTime * (runtime.reducedMotion ? 0.15 : 1);
    mat.uniforms.uAmt.value = stage.dust * stage.intro;
    mat.uniforms.uScale.value = dpr * (s.size.height / 900);
  });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}
