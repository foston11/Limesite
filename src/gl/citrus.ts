import * as THREE from 'three';

export type CitrusOpts = {
  clearcoat?: number;
  clearcoatRoughness?: number;
  envIntensity?: number;
  /** cut flesh that can glow from within (driven through emissiveIntensity) */
  glow?: boolean;
  /** multiplies the albedo, used to grade pale flesh toward living green */
  tint?: string;
  /** scales the normal map: deeper oil-gland pitting reads as real peel */
  normalScale?: number;
  /** reuse the normal map on the clearcoat so the glaze breaks up over every pore */
  coatPits?: boolean;
  /** waxy bloom of a fresh peel */
  sheen?: number;
  sheenColor?: string;
  /** faint self-illumination from the albedo: stands in for light scattering through the rind */
  sss?: number;
};

/**
 * Re-skins a Sketchfab glTF material with stock three.js PBR, keeping every
 * original map (albedo, normal, roughness, occlusion). Deliberately no custom
 * shader code: stock programs build fast and stay cached by the driver, while
 * custom noise shaders took seconds to compile the first time a scene appeared.
 */
export function makeCitrus(src: THREE.MeshStandardMaterial, o: CitrusOpts = {}) {
  const base = {
    map: src.map,
    normalMap: src.normalMap,
    normalScale: src.normalScale.clone().multiplyScalar(o.normalScale ?? 1),
    roughnessMap: src.roughnessMap,
    roughness: src.roughness,
    aoMap: src.aoMap,
    metalness: 0,
    envMapIntensity: o.envIntensity ?? 1,
    color: new THREE.Color(o.tint ?? '#ffffff'),
  };
  const m = o.clearcoat
    ? new THREE.MeshPhysicalMaterial({ ...base, clearcoat: o.clearcoat, clearcoatRoughness: o.clearcoatRoughness ?? 0.3,
        clearcoatNormalMap: o.coatPits ? src.normalMap : null,
        clearcoatNormalScale: base.normalScale.clone().multiplyScalar(0.8),
        sheen: o.sheen ?? 0,
        sheenColor: new THREE.Color(o.sheenColor ?? '#ffffff'),
        sheenRoughness: 0.55,
        ior: 1.45,
      })
    : new THREE.MeshStandardMaterial(base);
  if (o.sss) {
    m.emissive = new THREE.Color('#9fd23a');
    m.emissiveMap = src.map;
    m.emissiveIntensity = o.sss;
  }
  if (o.glow) {
    m.emissive = new THREE.Color('#ffffff');
    m.emissiveMap = src.map;
    m.emissiveIntensity = 0;
  }
  [m.map, m.normalMap, m.roughnessMap, m.aoMap].forEach((t) => {
    if (t) t.anisotropy = 4;
  });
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
