import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { runtime } from '../lib/stage';

/**
 * Real scanned citrus from Sketchfab (CC BY 4.0, see CREDITS.md):
 *  - lime.glb    "Lime (Game Ready / 2K PBR)" by Meerschaum Digital
 *  - halves.glb  the two cut halves from "Green Limes" by DigitalSouls (4K pulp)
 *  - limes.glb   the two whole limes from "Green Limes" by DigitalSouls
 *  - wedge.glb   "Limes should be free" by LordCinn (high-poly wedge)
 *
 * Files were re-packed with glTF-Transform (WebP textures, meshopt geometry);
 * geometry is untouched and textures keep their native resolution on desktop.
 */

export type Part = { geometry: THREE.BufferGeometry; material: THREE.MeshStandardMaterial };
export type Assets = {
  lime: Part;
  halfA: Part; // macro half: cut face on z = 0 facing +z, dome toward -z
  halfB: Part;
  limeB: Part;
  limeC: Part;
  wedge: Part;
};

/** Bakes node transforms and quantization into a plain float geometry. */
function bake(mesh: THREE.Mesh) {
  mesh.updateWorldMatrix(true, false);
  const src = mesh.geometry;
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'tangent', 'uv']) {
    const a = src.getAttribute(name) as THREE.BufferAttribute | undefined;
    if (!a) continue;
    const out = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) {
      out[i * a.itemSize] = a.getX(i);
      if (a.itemSize > 1) out[i * a.itemSize + 1] = a.getY(i);
      if (a.itemSize > 2) out[i * a.itemSize + 2] = a.getZ(i);
      if (a.itemSize > 3) out[i * a.itemSize + 3] = a.getW(i);
    }
    g.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
  }
  if (src.index) g.setIndex(src.index.clone());
  g.applyMatrix4(mesh.matrixWorld);
  const n = g.getAttribute('normal') as THREE.BufferAttribute;
  for (let i = 0; i < n.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(n, i).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/** Dominant axis of a point cloud (power iteration on the covariance). */
function principalAxis(g: THREE.BufferGeometry) {
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) c.add(new THREE.Vector3().fromBufferAttribute(p, i));
  c.divideScalar(p.count);
  const m = [0, 0, 0, 0, 0, 0]; // xx xy xz yy yz zz
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).sub(c);
    m[0] += v.x * v.x;
    m[1] += v.x * v.y;
    m[2] += v.x * v.z;
    m[3] += v.y * v.y;
    m[4] += v.y * v.z;
    m[5] += v.z * v.z;
  }
  let a = new THREE.Vector3(1, 0.3, 0.2).normalize();
  for (let k = 0; k < 40; k++) {
    a = new THREE.Vector3(
      m[0] * a.x + m[1] * a.y + m[2] * a.z,
      m[1] * a.x + m[3] * a.y + m[4] * a.z,
      m[2] * a.x + m[4] * a.y + m[5] * a.z,
    ).normalize();
  }
  return a;
}

/** Whole fruit: long axis along X, centred, max half-extent = 1. */
function normalizeWhole(g: THREE.BufferGeometry) {
  const axis = principalAxis(g);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(axis, new THREE.Vector3(1, 0, 0)));
  g.computeBoundingBox();
  const b = g.boundingBox!;
  const c = b.getCenter(new THREE.Vector3());
  const s = b.getSize(new THREE.Vector3());
  g.translate(-c.x, -c.y, -c.z);
  const k = 2 / Math.max(s.x, s.y, s.z);
  g.scale(k, k, k);
  g.computeBoundingSphere();
  return g;
}

/**
 * Cut half: finds the flat cut face (largest area sharing one normal),
 * turns it to +Z, puts its centre on the origin and scales the disc to r = 1.
 */
function normalizeHalf(g: THREE.BufferGeometry) {
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const nA = g.getAttribute('normal') as THREE.BufferAttribute;
  const idx = g.index!;
  const tris: { n: THREE.Vector3; a: number; c: THREE.Vector3; i: number }[] = [];
  const A = new THREE.Vector3();
  const B = new THREE.Vector3();
  const C = new THREE.Vector3();
  for (let t = 0; t < idx.count; t += 3) {
    const i0 = idx.getX(t);
    const i1 = idx.getX(t + 1);
    const i2 = idx.getX(t + 2);
    A.fromBufferAttribute(p, i0);
    B.fromBufferAttribute(p, i1);
    C.fromBufferAttribute(p, i2);
    const area = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A)).length() / 2;
    const n = new THREE.Vector3()
      .fromBufferAttribute(nA, i0)
      .add(new THREE.Vector3().fromBufferAttribute(nA, i1))
      .add(new THREE.Vector3().fromBufferAttribute(nA, i2))
      .normalize();
    tris.push({ n, a: area, c: A.clone().add(B).add(C).divideScalar(3), i: t });
  }
  const cands = [...tris].sort((x, y) => y.a - x.a).slice(0, 160);
  let best = cands[0].n;
  let bestA = -1;
  for (const cand of cands) {
    let sum = 0;
    for (const t of tris) if (t.n.dot(cand.n) > 0.97) sum += t.a;
    if (sum > bestA) {
      bestA = sum;
      best = cand.n;
    }
  }
  // refine: area-weighted mean normal + centroid of the face
  const nrm = new THREE.Vector3();
  const cen = new THREE.Vector3();
  let wa = 0;
  for (const t of tris) {
    if (t.n.dot(best) > 0.97) {
      nrm.addScaledVector(t.n, t.a);
      cen.addScaledVector(t.c, t.a);
      wa += t.a;
    }
  }
  nrm.normalize();
  cen.divideScalar(wa);
  g.translate(-cen.x, -cen.y, -cen.z);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(nrm, new THREE.Vector3(0, 0, 1)));
  g.computeBoundingBox();
  const s = g.boundingBox!.getSize(new THREE.Vector3());
  const k = 2 / Math.max(s.x, s.y);
  g.scale(k, k, k);
  g.computeBoundingSphere();
  return g;
}

function firstMeshes(gltf: GLTF) {
  const out: THREE.Mesh[] = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh);
  });
  return out;
}

function part(mesh: THREE.Mesh, kind: 'whole' | 'half'): Part {
  const g = bake(mesh);
  return {
    geometry: kind === 'half' ? normalizeHalf(g) : normalizeWhole(g),
    material: mesh.material as THREE.MeshStandardMaterial,
  };
}

export type HeroAssets = Pick<Assets, 'lime'>;
export type HalvesAssets = Pick<Assets, 'halfA' | 'halfB'>;
export type WorldAssets = Pick<Assets, 'limeB' | 'limeC' | 'wedge'>;

export type AssetStreams = {
  /** the whole lime: the only thing the preloader waits for */
  hero: Promise<HeroAssets>;
  /** cut halves (largest file), streamed while the visitor is still in scene one */
  halves: Promise<HalvesAssets>;
  /** whole limes and the wedge for the grove */
  world: Promise<WorldAssets>;
};

let streams: AssetStreams | null = null;

export function loadAssets(): AssetStreams {
  if (streams) return streams;
  const base = import.meta.env.BASE_URL;
  const m = runtime.lowPower ? '-m' : '';
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const heroBytes = runtime.lowPower ? 398e3 : 1085e3;

  const hero = loader
    .loadAsync(`${base}models/lime${m}.glb`, (e) => {
      runtime.loaded = Math.min(1, e.loaded / heroBytes);
    })
    .then((g) => {
      runtime.loaded = 1;
      return { lime: part(firstMeshes(g)[0], 'whole') };
    });

  // later files start once the lime has landed, so it gets the whole connection first
  const halves = hero.then(() =>
    loader.loadAsync(`${base}models/halves${m}.glb`).then((g) => {
      const hv = firstMeshes(g);
      // halves.glb holds Object_2 (the macro half) and Object_3
      const a = hv.find((x) => (x.material as THREE.Material).name.includes('lambert4')) ?? hv[0];
      const b = hv.find((x) => x !== a)!;
      return { halfA: part(a, 'half'), halfB: part(b, 'half') };
    }),
  );

  const world = halves.then(() =>
    Promise.all([loader.loadAsync(`${base}models/limes.glb`), loader.loadAsync(`${base}models/wedge.glb`)]).then(([limes, wedge]) => {
      const lm = firstMeshes(limes);
      const first = lm.find((x) => x.name.includes('Object_0') || x.geometry.name.includes('Object_0')) ?? lm[0];
      return {
        limeB: part(first, 'whole'),
        limeC: part(lm.find((x) => x !== first) ?? lm[0], 'whole'),
        wedge: part(firstMeshes(wedge)[0], 'whole'),
      };
    }),
  );

  streams = { hero, halves, world };
  return streams;
}
