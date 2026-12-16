import * as THREE from 'three';
import { simplex3, studioEnv } from './glsl/chunks';

/** Uniforms shared by every chrome surface (same objects => one write per frame). */
export const shared = {
  uTime: { value: 0 },
  uEnv: { value: 1 },
  uEnvRot: { value: 0 },
  uExposure: { value: 1 },
};

const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uMorph;
  uniform float uTwist;
  uniform float uNoiseAmp;
  uniform float uNoiseFreq;
  uniform float uNoiseSpeed;
  uniform float uRipple;
  uniform float uRibs;
  uniform float uStretch;
  uniform float uSeed;
  uniform float uEps;

  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying float vCavity;

  const float PI = 3.141592653589793;

  ${simplex3}

  mat2 rot2(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

#ifdef PARAM_SHAPE
  // Parametric surface on the unit square: sphere <-> torus, with ribs, stretch and twist.
  vec3 baseShape(vec2 uv, out vec3 ref){
    float a = uv.x * 2.0 * PI;
    float th = clamp(uv.y, 0.0006, 0.9994) * PI;
    vec3 sph = vec3(sin(th) * cos(a), cos(th), sin(th) * sin(a));

    float t = uv.y * 2.0 * PI + PI;
    float R = 0.78, r = 0.36;
    vec3 tor = vec3((R + r * cos(t)) * cos(a), r * sin(t), (R + r * cos(t)) * sin(a));
    vec3 torRef = vec3(R * cos(a), 0.0, R * sin(a));

    vec3 p = mix(sph, tor, uMorph);
    ref = torRef * uMorph;

    // ribs: slow meridian swelling
    vec3 outward = p - ref;
    p += outward * uRibs * 0.10 * sin(a * 9.0 + uTime * 0.35) * sin(th);

    p.y *= uStretch;
    ref.y *= uStretch;

    float tw = p.y * uTwist;
    p.xz = rot2(tw) * p.xz;
    ref.xz = rot2(tw) * ref.xz;
    return p;
  }
#endif

  float field(vec3 p){
    vec3 q = p * uNoiseFreq + uSeed;
    float t = uTime * uNoiseSpeed;
    vec3 w = vec3(
      snoise(q + vec3(0.0, t, 0.0)),
      snoise(q + vec3(5.2, -t, 1.3)),
      snoise(q + vec3(-2.1, 3.7, t))
    );
    float n = snoise(q * 0.9 + w * 0.32 + vec3(0.0, 0.0, t * 1.2));
    return n;
  }

  float disp(vec3 p, out float f){
    f = field(p);
    float rip = uRipple * 0.045 * sin(p.y * 11.0 - uTime * 1.4 + f * 2.0);
    return f * uNoiseAmp + rip;
  }

  void main(){
#ifdef PARAM_SHAPE
    vec3 ref;
    vec3 b = baseShape(uv, ref);
    vec3 r2;
    float e = 1.0 / 400.0;
    float dv = uv.y < 0.5 ? e : -e;
    vec3 bu = baseShape(uv + vec2(e, 0.0), r2);
    vec3 bv = baseShape(uv + vec2(0.0, dv), r2);
    vec3 nb = cross(bu - b, bv - b) * sign(dv);
    if (dot(nb, nb) < 1e-14) nb = b - ref;
    nb = normalize(nb);
    if (dot(nb, b - ref) < 0.0) nb = -nb;
#else
    vec3 b = position;
    vec3 nb = normalize(normal);
#endif

    // displace along the base normal; rebuild the normal with the tangent trick
    vec3 up = abs(nb.y) < 0.98 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 t1 = normalize(cross(nb, up));
    vec3 t2 = normalize(cross(nb, t1));
    float f0, f1, f2;
    vec3 p0 = b + nb * disp(b, f0);
    vec3 b1 = b + t1 * uEps;
    vec3 b2 = b + t2 * uEps;
    vec3 p1 = b1 + nb * disp(b1, f1);
    vec3 p2 = b2 + nb * disp(b2, f2);
    vec3 n = normalize(cross(p1 - p0, p2 - p0));
    if (dot(n, nb) < 0.0) n = -n;

    vCavity = f0;
    vec4 world = modelMatrix * vec4(p0, 1.0);
    vWorldPos = world.xyz;
    vNormalW = normalize(mat3(modelMatrix) * n);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragment = /* glsl */ `
  uniform float uExposure;
  uniform float uOpacity;
  uniform float uIri;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying float vCavity;

  ${studioEnv}

  void main(){
    vec3 N = normalize(vNormalW);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 col = shadeChrome(N, V, vCavity, uIri);
    col = acesFilm(col * uExposure);
    gl_FragColor = vec4(col, uOpacity);
    #include <colorspace_fragment>
  }
`;

export type ChromeParams = {
  morph?: number;
  twist?: number;
  noiseAmp?: number;
  noiseFreq?: number;
  noiseSpeed?: number;
  ripple?: number;
  ribs?: number;
  stretch?: number;
  seed?: number;
  iri?: number;
  parametric?: boolean;
};

export type ChromeMaterial = THREE.ShaderMaterial & {
  uniforms: Record<string, THREE.IUniform<number>>;
};

export function createChromeMaterial(p: ChromeParams = {}): ChromeMaterial {
  const m = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    defines: p.parametric === false ? {} : { PARAM_SHAPE: '' },
    side: p.parametric === false ? THREE.FrontSide : THREE.DoubleSide,
    uniforms: {
      ...shared,
      uMorph: { value: p.morph ?? 0 },
      uTwist: { value: p.twist ?? 0 },
      uNoiseAmp: { value: p.noiseAmp ?? 0.15 },
      uNoiseFreq: { value: p.noiseFreq ?? 1.2 },
      uNoiseSpeed: { value: p.noiseSpeed ?? 0.22 },
      uRipple: { value: p.ripple ?? 0 },
      uRibs: { value: p.ribs ?? 0 },
      uStretch: { value: p.stretch ?? 1 },
      uSeed: { value: p.seed ?? 0 },
      uEps: { value: 0.012 },
      uOpacity: { value: 1 },
      uIri: { value: p.iri ?? 1 },
    },
  });
  return m as ChromeMaterial;
}
