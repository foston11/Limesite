import { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { studioEnv } from './glsl/chunks';
import { shared } from './chromeMaterial';
import { stage, pointer, fx } from '../lib/stage';

/**
 * Scene 03: a full-screen raymarched field of liquid chrome.
 * Eight metaballs blend with a smooth-min; `form` walks them through
 * cohesion -> dispersal -> orbit ring -> a ring that opens past the lens.
 */
const vertex = /* glsl */ `
  varying vec2 vUv;
  void main(){
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform float uExposure;
  uniform float uPresence;
  uniform float uForm;
  uniform float uFlow;
  uniform float uAspect;
  uniform float uFit;
  uniform float uSteps;
  uniform vec2 uPointer;
  uniform vec2 uRes;
  varying vec2 vUv;

  ${studioEnv}

  #define N_BALLS 8

  float hash1(float n){ return fract(sin(n * 127.1) * 43758.5453); }

  float smin(float a, float b, float k){
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }

  vec3 ballPos(float i, float t){
    // dispersed: lissajous drift across the frame
    float sx = min(uAspect, 1.9);
    vec3 scatter = vec3(
      sin(t * (0.31 + hash1(i) * 0.25) + i * 1.71) * 1.3 * sx,
      cos(t * (0.27 + hash1(i + 3.0) * 0.22) + i * 2.37) * 1.05,
      sin(t * 0.23 + i * 0.93) * 0.7
    );
    // orbit ring facing the lens, slowly precessing
    float ang = i / float(N_BALLS) * 6.28318 + t * 0.32;
    float rr = 1.05 * min(1.0, uAspect * 0.85) + max(uForm - 2.0, 0.0) * 3.4;
    vec3 ring = vec3(cos(ang) * rr, sin(ang) * rr, sin(ang * 2.0 + t) * 0.15);
    ring.z += max(uForm - 2.0, 0.0) * 2.2;
    vec3 p = mix(vec3(0.0), scatter, smoothstep(0.0, 1.0, clamp(uForm, 0.0, 1.0)));
    p = mix(p, ring, smoothstep(0.0, 1.0, clamp(uForm - 1.0, 0.0, 1.0)));
    return p;
  }

  float ballRadius(float i){
    float merged = 0.78;
    float apart = 0.22 + hash1(i + 7.0) * 0.22;
    float r = mix(merged, apart, smoothstep(0.0, 1.0, clamp(uForm, 0.0, 1.0)));
    r = mix(r, 0.36, smoothstep(0.0, 1.0, clamp(uForm - 1.0, 0.0, 1.0)));
    return r * uPresence;
  }

  float map(vec3 p){
    float t = uTime * 0.6 + uFlow;
    float d = 1e5;
    for (int i = 0; i < N_BALLS; i++){
      float fi = float(i);
      d = smin(d, length(p - ballPos(fi, t)) - ballRadius(fi), 0.5 + 0.12 * clamp(uForm - 1.0, 0.0, 1.0));
    }
    // viscous surface tremor
    float k = clamp(uForm, 0.0, 1.0) * 0.6 + 0.4;
    d += 0.022 * k * sin(p.x * 5.0 + t * 1.3) * sin(p.y * 6.0 - t) * sin(p.z * 4.0 + t * 0.7);
    return d;
  }

  vec3 calcNormal(vec3 p){
    const vec2 e = vec2(0.0015, -0.0015);
    return normalize(
      e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) +
      e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
  }

  void main(){
    if (uPresence < 0.001) discard;
    vec2 ndc = vUv * 2.0 - 1.0;
    float tanHalf = tan(radians(17.5));
    vec3 ro = vec3(uPointer.x * 0.25, uPointer.y * 0.18, 4.2 * uFit);
    vec3 target = vec3(0.0);
    vec3 fw = normalize(target - ro);
    vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(rt, fw);
    vec3 rd = normalize(fw + rt * ndc.x * tanHalf * uAspect + up * ndc.y * tanHalf);

    float px = 2.0 * tanHalf / uRes.y;
    float t = 0.5;
    float minD = 1e5;
    float tMin = 0.0;
    bool hit = false;
    for (int i = 0; i < 80; i++){
      if (float(i) >= uSteps) break;
      vec3 p = ro + rd * t;
      float d = map(p);
      float tol = px * t;
      if (d < minD){ minD = d; tMin = t; }
      if (d < tol * 0.6){ hit = true; break; }
      t += d * 0.95;
      if (t > 16.0) break;
    }

    float alpha = 1.0;
    if (!hit){
      float edge = px * tMin * 1.6;
      alpha = 1.0 - smoothstep(0.0, edge, minD);
      if (alpha <= 0.002) discard;
      t = tMin;
    }

    vec3 pos = ro + rd * t;
    vec3 N = calcNormal(pos);
    vec3 V = -rd;
    float cav = clamp(map(pos + N * 0.25) * 3.0 - 0.4, -1.0, 1.0);
    vec3 col = shadeChrome(N, V, cav, 1.0);
    col = acesFilm(col * uExposure);
    // premultiplied into a linear half-res target; composited below
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;


const compositeFrag = /* glsl */ `
  uniform sampler2D tLiquid;
  varying vec2 vUv;
  void main(){
    vec4 c = texture2D(tLiquid, vUv);
    if (c.a < 0.002) discard;
    gl_FragColor = vec4(c.rgb / c.a, c.a);
    #include <colorspace_fragment>
    #include <premultiplied_alpha_fragment>
  }
`;

const RES_SCALE = 0.5;

export default function LiquidField({ lowPower }: { lowPower: boolean }) {
  const mesh = useRef<THREE.Mesh>(null);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const gl = useThree((s) => s.gl);

  const geometry = useMemo(() => {
    // single oversized triangle covering the viewport
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    return g;
  }, []);

  const target = useMemo(
    () =>
      new THREE.WebGLRenderTarget(4, 4, {
        type: THREE.HalfFloatType,
        depthBuffer: false,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
      }),
    [],
  );

  const marchMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        blending: THREE.NoBlending,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          ...shared,
          uPresence: { value: 0 },
          uForm: { value: 0 },
          uFlow: { value: 0 },
          uAspect: { value: 1 },
          uFit: { value: 1 },
          uSteps: { value: lowPower ? 52 : 72 },
          uPointer: { value: new THREE.Vector2() },
          uRes: { value: new THREE.Vector2(1, 1) },
        },
      }),
    [lowPower],
  );

  const pass = useMemo(() => {
    const scene = new THREE.Scene();
    const m = new THREE.Mesh(geometry, marchMaterial);
    m.frustumCulled = false;
    scene.add(m);
    return { scene, camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
  }, [geometry, marchMaterial]);

  const compositeMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: compositeFrag,
        transparent: true,
        premultipliedAlpha: true,
        depthTest: false,
        depthWrite: false,
        uniforms: { tLiquid: { value: target.texture } },
      }),
    [target],
  );

  useEffect(
    () => () => {
      marchMaterial.dispose();
      compositeMaterial.dispose();
      geometry.dispose();
      target.dispose();
    },
    [marchMaterial, compositeMaterial, geometry, target],
  );

  // compile the march program up front so the first liquid frame doesn't hitch
  useEffect(() => {
    gl.compile(pass.scene, pass.camera);
  }, [gl, pass]);

  // march into the half-res target before the main render
  useFrame(() => {
    const m = mesh.current;
    const active = stage.liquid > 0.001;
    if (m) m.visible = active;
    if (!active) return;

    const w = Math.max(2, Math.round(size.width * dpr * RES_SCALE));
    const h = Math.max(2, Math.round(size.height * dpr * RES_SCALE));
    if (target.width !== w || target.height !== h) target.setSize(w, h);

    const u = marchMaterial.uniforms;
    u.uPresence.value = stage.liquid;
    u.uForm.value = stage.form;
    u.uFlow.value = stage.flow;
    const aspect = size.width / size.height;
    u.uAspect.value = aspect;
    u.uFit.value = aspect < 1.25 ? 1 + (1.25 - aspect) * 1.3 : 1;
    u.uRes.value.set(w, h);
    (u.uPointer.value as THREE.Vector2).set(pointer.x * (1 + fx.press * 1.6 + fx.kick), pointer.y * (1 + fx.press * 1.6 + fx.kick));

    const prev = gl.getRenderTarget();
    gl.setRenderTarget(target);
    gl.setClearColor(0x000000, 0);
    gl.clear(true, false, false);
    gl.render(pass.scene, pass.camera);
    gl.setRenderTarget(prev);
  }, -1);

  return <mesh ref={mesh} geometry={geometry} material={compositeMaterial} frustumCulled={false} renderOrder={10} />;
}
