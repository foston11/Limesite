import * as THREE from 'three';
import { simplex3, worley3 } from './glsl/chunks';

/** Uniforms shared by every citrus surface, advanced once per frame. */
export const citrus = {
  uTime: { value: 0 },
  uPulpGlow: { value: 0.35 },
};

export type CitrusOpts = {
  /** oil-gland micro-relief depth (world units at radius 1) */
  pores?: number;
  /** glands per unit */
  poreFreq?: number;
  /** cut surface lives on local z = 0 facing +z: enables pulp shading */
  pulp?: boolean;
  clearcoat?: number;
  clearcoatRoughness?: number;
  envIntensity?: number;
  side?: THREE.Side;
  /** skip the procedural layers: plain PBR for distant, instanced fruit */
  plain?: boolean;
};

/**
 * Upgrades a Sketchfab glTF material to a physical citrus material.
 *
 * Every original map (albedo, normal, roughness, occlusion) is kept untouched.
 * On top of it we add what a 2K/4K texture can't hold up close: procedural
 * oil-gland pores on the peel, radial juice vesicles on cut pulp, a waxy
 * clearcoat, and a soft subsurface lift for the flesh.
 */
export function makeCitrus(src: THREE.MeshStandardMaterial, o: CitrusOpts = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    map: src.map,
    normalMap: src.normalMap,
    normalScale: src.normalScale.clone(),
    roughnessMap: src.roughnessMap,
    roughness: src.roughness,
    aoMap: src.aoMap,
    aoMapIntensity: 1,
    metalness: 0,
    clearcoat: o.clearcoat ?? 0.55,
    clearcoatRoughness: o.clearcoatRoughness ?? 0.32,
    specularIntensity: 0.9,
    ior: 1.45,
    envMapIntensity: o.envIntensity ?? 1,
    side: o.side ?? THREE.FrontSide,
  });
  [m.map, m.normalMap, m.roughnessMap, m.aoMap].forEach((t) => {
    if (t) t.anisotropy = 8;
  });

  if (o.plain) return m;

  const local = {
    uPores: { value: o.pores ?? 0.004 },
    uPoreFreq: { value: o.poreFreq ?? 34 },
    uPulp: { value: o.pulp ? 1 : 0 },
  };

  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, local, citrus);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCPos;\nvarying vec3 vCNrm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCPos = position;\nvCNrm = normal;');

    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
varying vec3 vCPos;
varying vec3 vCNrm;
uniform float uPores;
uniform float uPoreFreq;
uniform float uPulp;
uniform float uPulpGlow;
uniform float uTime;
${simplex3}
${worley3}
vec3 cPerturb(vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDir) {
  vec3 sx = normalize(dFdx(surf_pos));
  vec3 sy = normalize(dFdy(surf_pos));
  vec3 r1 = cross(sy, surf_norm);
  vec3 r2 = cross(surf_norm, sx);
  float det = dot(sx, r1) * faceDir;
  vec3 grad = sign(det) * (dHdxy.x * r1 + dHdxy.y * r2);
  return normalize(abs(det) * surf_norm - grad);
}
`,
      )
      // height field + albedo micro-variation (runs before lighting inputs)
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
float cPulpM = uPulp * smoothstep(0.82, 0.94, normalize(vCNrm).z) * (1.0 - smoothstep(0.015, 0.06, abs(vCPos.z)));
// peel: pitted oil glands over a slow undulation (skipped where too fine to read)
vec3 pp = vCPos * uPoreFreq;
float fadeP = 1.0 - smoothstep(0.18, 0.55, length(fwidth(pp)));
float gland = 1.0;
float peelH = 0.0;
if (cPulpM < 0.999 && fadeP > 0.01 && uPores > 0.0001) {
  float gMod = 0.45 + 0.55 * smoothstep(-0.6, 0.7, snoise(pp * 0.17 + 3.1));
  gland = mix(1.0, smoothstep(0.05, 0.42, worley(pp)), gMod);
  peelH = gland + snoise(pp * 0.31) * 0.45;
}
// pulp: juice vesicles, elongated along the radius (only on the cut face)
float ves = 1.0;
float fadeV = 0.0;
if (cPulpM > 0.001) {
  float pr = length(vCPos.xy);
  float pa = atan(vCPos.y, vCPos.x);
  vec3 pv = vec3(pr * 15.0, pa * max(pr, 0.12) * 46.0, 0.5);
  fadeV = 1.0 - smoothstep(0.18, 0.55, length(fwidth(pv)));
  ves = 1.0 - smoothstep(0.0, 0.62, worley(pv));
}
float cH = mix(peelH, ves, cPulpM);
float cFade = mix(fadeP, fadeV, cPulpM);
float cAmp = mix(uPores, 0.006 * uPulp, cPulpM) * cFade;
diffuseColor.rgb *= mix(1.0, 0.86 + 0.14 * gland, (1.0 - cPulpM) * step(0.0001, uPores) * cFade);
diffuseColor.rgb *= mix(1.0, 0.92 + 0.16 * ves, cPulpM * cFade);
// grade the pale flesh toward a living lime green
diffuseColor.rgb *= mix(vec3(1.0), vec3(0.74, 0.92, 0.46), cPulpM * 0.75);
`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.38, cPulpM);
roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.8, (1.0 - cPulpM) * (1.0 - gland) * cFade);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `#include <normal_fragment_maps>
{
  vec3 sp = -vViewPosition;
  vec2 dH = vec2(
    dFdx(cH) / max(length(dFdx(sp)), 1e-6),
    dFdy(cH) / max(length(dFdy(sp)), 1e-6)
  ) * cAmp;
  normal = cPerturb(sp, normal, dH, faceDirection);
}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `#include <emissivemap_fragment>
{
  float fres = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0);
  totalEmissiveRadiance += diffuseColor.rgb * cPulpM * uPulpGlow * (0.55 + 0.45 * fres) * (0.85 + 0.3 * ves);
}`,
      );
  };
  m.customProgramCacheKey = () => `citrus-${o.pulp ? 1 : 0}`;
  return m;
}

/**
 * Water / juice beads. Reflective, lightly tinted and translucent. No
 * transmission: that would re-render the whole scene for every frame.
 */
export function makeDroplet() {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color('#b9d9a0'),
    roughness: 0.02,
    metalness: 0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    envMapIntensity: 3.2,
  });
}
