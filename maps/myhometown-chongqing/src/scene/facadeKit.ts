import * as THREE from 'three';
import { createSignTexture } from '../textures';

/**
 * Facade kit — the parts a Chongqing residential block is assembled from.
 *
 * Architecture follows the BuildingGeneratorThreeJS approach (MIT): a building
 * is not a box with a texture, it is a grid of real parts placed by rule. That
 * project ships a ~33 MB GLB kit which cannot live inside this single-file
 * build, so every part here is generated as a unit-scale primitive instead.
 *
 * All parts are unit-sized so one geometry serves thousands of instances; the
 * per-instance matrix carries position, yaw and scale. That keeps the whole
 * city at a handful of draw calls no matter how many blocks exist.
 */

export type SignKey = 'sign0' | 'sign1' | 'sign2' | 'sign3' | 'sign4' | 'sign5';

export type PartKey =
  | 'glassLit0' | 'glassLit1' | 'glassDim'
  | 'reveal'
  | 'cage'
  | 'ac'
  | 'balcony'
  | 'railing'
  | 'roof'
  | 'tank'
  | 'awningRed'
  | 'awningBlue'
  | 'lantern'
  | SignKey;

export interface PartSpec {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
}

/** Unit recessed window reveal: jambs + head + sill in one merged mesh. */
function makeRevealGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const t = 0.06;
  const push = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    parts.push(g);
  };
  // head / sill
  push(1, t, 1, 0, 0.5, -0.5);
  push(1, t, 1, 0, -0.5, -0.5);
  // jambs
  push(t, 1, 1, -0.5, 0, -0.5);
  push(t, 1, 1, 0.5, 0, -0.5);
  return mergeAll(parts);
}

/** Unit glass pane, sits on the z=0 plane facing +Z. */
function makeGlassGeo(): THREE.BufferGeometry {
  return new THREE.PlaneGeometry(1, 1);
}

/**
 * Unit security cage (凸出式防盗网): outer frame + vertical bars + a floor
 * grating, merged. Projecting 1 unit along +Z, so the instance scale sets depth.
 */
function makeCageGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const bar = 0.045;
  const push = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    parts.push(g);
  };
  // top and bottom rails
  push(1, bar, 1, 0, 0.5, 0.5);
  push(1, bar, 1, 0, -0.5, 0.5);
  // vertical front bars
  for (let i = 0; i <= 4; i++) {
    push(bar, 1, bar, -0.5 + i * 0.25, 0, 1);
  }
  // side returns
  push(bar, bar, 1, -0.5, 0.5, 0.5);
  push(bar, bar, 1, 0.5, 0.5, 0.5);
  push(bar, bar, 1, -0.5, -0.5, 0.5);
  push(bar, bar, 1, 0.5, -0.5, 0.5);
  return mergeAll(parts);
}

/** Unit AC condenser: body plus a fan grille disc, hanging on +Y face. */
function makeAcGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const body = new THREE.BoxGeometry(1, 0.66, 0.5);
  body.translate(0, 0, 0);
  parts.push(body);
  const grille = new THREE.CylinderGeometry(0.26, 0.26, 0.04, 10);
  grille.rotateX(Math.PI * 0.5);
  grille.translate(0, 0, 0.27);
  parts.push(grille);
  return mergeAll(parts);
}

/** Unit balcony slab plus its front rail, merged. Origin at slab centre. */
function makeBalconyGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const slab = new THREE.BoxGeometry(1, 0.12, 1);
  slab.translate(0, 0, 0);
  parts.push(slab);
  // front rail
  const rail = new THREE.BoxGeometry(1, 0.05, 0.05);
  rail.translate(0, 0.42, 0.48);
  parts.push(rail);
  const mid = new THREE.BoxGeometry(1, 0.04, 0.04);
  mid.translate(0, 0.24, 0.48);
  parts.push(mid);
  // balusters
  for (let i = 0; i <= 6; i++) {
    const bar = new THREE.BoxGeometry(0.035, 0.46, 0.035);
    bar.translate(-0.5 + i * (1 / 6), 0.23, 0.48);
    parts.push(bar);
  }
  // side returns
  for (const sx of [-1, 1]) {
    const side = new THREE.BoxGeometry(0.04, 0.46, 1);
    side.translate(sx * 0.48, 0.23, 0);
    parts.push(side);
  }
  return mergeAll(parts);
}

/** Unit rooftop water tank on a short stand. */
function makeTankGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const tank = new THREE.CylinderGeometry(0.42, 0.42, 1, 12);
  tank.translate(0, 0.62, 0);
  parts.push(tank);
  const stand = new THREE.CylinderGeometry(0.3, 0.42, 0.24, 8);
  stand.translate(0, 0.1, 0);
  parts.push(stand);
  return mergeAll(parts);
}

/** Unit shed awning sloping out from a shopfront. */
function makeAwningGeo(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1, 0.05, 1);
  g.rotateX(-0.34);
  g.translate(0, 0, 0.5);
  return g;
}

/** Unit red silk lantern: an oblate sphere. Scale sets size. */
function makeLanternGeo(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(0.5, 10, 8);
  g.scale(1, 1.3, 1);
  return g;
}

/** Unit 悬山 gable roof: 1×1 footprint, ridge along Z at y=1. */
function makeGableRoofGeo(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const v = new Float32Array([
    -0.5, 0, 0.5, -0.5, 0, -0.5, 0, 1, -0.5,
    -0.5, 0, 0.5, 0, 1, -0.5, 0, 1, 0.5,
    0.5, 0, -0.5, 0.5, 0, 0.5, 0, 1, 0.5,
    0.5, 0, -0.5, 0, 1, 0.5, 0, 1, -0.5,
    -0.5, 0, -0.5, 0.5, 0, -0.5, 0, 1, -0.5,
    0.5, 0, 0.5, -0.5, 0, 0.5, 0, 1, 0.5,
  ]);
  geo.setAttribute('position', new THREE.BufferAttribute(v, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Minimal geometry merge (avoids pulling in BufferGeometryUtils per part). */
function mergeAll(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let vertexCount = 0;
  let indexCount = 0;
  for (const g of geos) {
    const pos = g.getAttribute('position');
    vertexCount += pos.count;
    indexCount += g.getIndex() ? g.getIndex()!.count : pos.count;
  }

  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices = new Uint32Array(indexCount);

  let vOff = 0;
  let iOff = 0;
  for (const g of geos) {
    const pos = g.getAttribute('position');
    const nrm = g.getAttribute('normal');
    const uv = g.getAttribute('uv');
    positions.set(pos.array as Float32Array, vOff * 3);
    if (nrm) normals.set(nrm.array as Float32Array, vOff * 3);
    if (uv) uvs.set(uv.array as Float32Array, vOff * 2);

    const idx = g.getIndex();
    if (idx) {
      const arr = idx.array;
      for (let i = 0; i < arr.length; i++) indices[iOff + i] = arr[i] + vOff;
      iOff += arr.length;
    } else {
      for (let i = 0; i < pos.count; i++) indices[iOff + i] = vOff + i;
      iOff += pos.count;
    }
    vOff += pos.count;
    g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  out.setIndex(new THREE.BufferAttribute(indices, 1));
  return out;
}

/** Build the full kit once, sharing textures with the diorama. */
export function buildFacadeKit(windowTextures: THREE.Texture[], tiledWinTex: THREE.Texture): Map<PartKey, PartSpec> {
  const kit = new Map<PartKey, PartSpec>();

  const revealMat = new THREE.MeshStandardMaterial({ color: 0x6e655a, roughness: 0.95 });
  kit.set('reveal', { geo: makeRevealGeo(), mat: revealMat });

  // Three glass variants so a block does not read as one repeated cell
  const glassMats = [
    new THREE.MeshStandardMaterial({
      map: windowTextures[0],
      emissiveMap: windowTextures[0],
      emissive: new THREE.Color(0xffb870),
      emissiveIntensity: 0.7,
      roughness: 0.35,
    }),
    new THREE.MeshStandardMaterial({
      map: windowTextures[1] ?? windowTextures[0],
      emissiveMap: windowTextures[1] ?? windowTextures[0],
      emissive: new THREE.Color(0xbcd8ff),
      emissiveIntensity: 0.6,
      roughness: 0.3,
    }),
    new THREE.MeshStandardMaterial({
      map: tiledWinTex,
      emissiveMap: tiledWinTex,
      emissive: new THREE.Color(0x9aa8bc),
      emissiveIntensity: 0.12,
      roughness: 0.4,
    }),
  ];
  const glassGeo = makeGlassGeo();
  kit.set('glassLit0', { geo: glassGeo, mat: glassMats[0] });
  kit.set('glassLit1', { geo: glassGeo, mat: glassMats[1] });
  kit.set('glassDim', { geo: glassGeo, mat: glassMats[2] });

  kit.set('cage', {
    geo: makeCageGeo(),
    mat: new THREE.MeshStandardMaterial({ color: 0x24282e, roughness: 0.5, metalness: 0.68 }),
  });

  kit.set('ac', {
    geo: makeAcGeo(),
    mat: new THREE.MeshStandardMaterial({ color: 0xb8b4aa, roughness: 0.7, metalness: 0.1 }),
  });

  kit.set('balcony', {
    geo: makeBalconyGeo(),
    mat: new THREE.MeshStandardMaterial({ color: 0x8d887c, roughness: 0.9 }),
  });

  kit.set('roof', {
    geo: makeGableRoofGeo(),
    mat: new THREE.MeshStandardMaterial({
      color: 0x4c5866,
      roughness: 0.62,
      metalness: 0.12,
      side: THREE.DoubleSide,
    }),
  });

  kit.set('tank', {
    geo: makeTankGeo(),
    mat: new THREE.MeshStandardMaterial({ color: 0xaeb6c0, roughness: 0.35, metalness: 0.7 }),
  });

  kit.set('lantern', {
    geo: makeLanternGeo(),
    mat: new THREE.MeshStandardMaterial({
      color: 0xc4231c,
      emissive: 0xff4a2a,
      emissiveIntensity: 1.5,
      roughness: 0.55,
    }),
  });

  // Shopfront signs. Real names from the Chongqing street, so the far blocks
  // read as a working neighbourhood rather than generic light boxes.
  const signSpecs: Array<{ text: string; bg: string; fg: string; glow: string }> = [
    { text: '重庆老火锅', bg: '#8e1a14', fg: '#ffd45e', glow: '#ff8a5c' },
    { text: '山城小面', bg: '#c8981f', fg: '#5a1a0e', glow: '#ffd98a' },
    { text: '冰粉凉虾', bg: '#1f4a6b', fg: '#e8f2ff', glow: '#8cc6ff' },
    { text: '老 茶 馆', bg: '#2f2418', fg: '#e0bb72', glow: '#ffcb7a' },
    { text: '串串香', bg: '#a8241c', fg: '#ffe08a', glow: '#ff9a5e' },
    { text: '江湖菜', bg: '#24502f', fg: '#e8f0d8', glow: '#9cd48a' },
  ];

  // One material per sign so each keeps its own words. Six extra draw calls is
  // the price of readable text; a single atlas texture would blur them.
  const signGeo = new THREE.PlaneGeometry(1, 1);
  signSpecs.forEach((spec, i) => {
    const tex = createSignTexture({
      text: spec.text,
      width: 256,
      height: 96,
      bg: spec.bg,
      fg: spec.fg,
      glow: spec.glow,
      border: spec.fg,
      fontSize: 54,
    });
    kit.set(`sign${i}` as PartKey, {
      geo: signGeo,
      mat: new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.85,
        roughness: 0.5,
        side: THREE.DoubleSide,
      }),
    });
  });

  const awningGeo = makeAwningGeo();
  kit.set('awningRed', {
    geo: awningGeo,
    mat: new THREE.MeshStandardMaterial({ color: 0x8e2b26, roughness: 0.82, side: THREE.DoubleSide }),
  });
  kit.set('awningBlue', {
    geo: awningGeo,
    mat: new THREE.MeshStandardMaterial({ color: 0x24466b, roughness: 0.82, side: THREE.DoubleSide }),
  });

  return kit;
}

/**
 * Collects per-part instance matrices, then emits one InstancedMesh per part.
 * Two passes are required because InstancedMesh needs its count up front.
 */
export class InstanceCollector {
  private buckets = new Map<string, THREE.Matrix4[]>();

  add(key: string, matrix: THREE.Matrix4): void {
    let arr = this.buckets.get(key);
    if (!arr) {
      arr = [];
      this.buckets.set(key, arr);
    }
    arr.push(matrix.clone());
  }

  build(kit: Map<PartKey, PartSpec>, group: THREE.Group): { meshes: number; instances: number } {
    let meshes = 0;
    let instances = 0;
    for (const [key, matrices] of this.buckets) {
      const spec = kit.get(key as PartKey);
      if (!spec || matrices.length === 0) continue;
      const mesh = new THREE.InstancedMesh(spec.geo, spec.mat, matrices.length);
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      for (let i = 0; i < matrices.length; i++) mesh.setMatrixAt(i, matrices[i]);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      group.add(mesh);
      meshes += 1;
      instances += matrices.length;
    }
    return { meshes, instances };
  }

  partCount(): number {
    let n = 0;
    for (const arr of this.buckets.values()) n += arr.length;
    return n;
  }
}
