import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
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

export type SignKey =
  | 'sign0' | 'sign1' | 'sign2' | 'sign3' | 'sign4' | 'sign5' | 'sign6' | 'sign7'
  | 'sign8' | 'sign9' | 'sign10' | 'sign11' | 'sign12' | 'sign13'
  | 'vsign0' | 'vsign1' | 'vsign2' | 'vsign3' | 'vsign4' | 'vsign5' | 'vsign6' | 'vsign7';

export type PartKey =
  | 'glassLit0' | 'glassLit1' | 'glassLit2' | 'glassDim'
  | 'reveal'
  | 'cage'
  | 'ac'
  | 'balcony'
  | 'railing'
  | 'roof'
  | 'roofStair'
  | 'roofParapet'
  | 'tank'
  | 'conduit'
  | 'awningRed'
  | 'awningBlue'
  | 'awningGreen'
  | 'awningAmber'
  | 'lantern'
  | 'taxiBody' | 'taxiGlass' | 'taxiWheel'
  | 'personBody' | 'personHead'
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

  // Pair of copper lines + drain hose dropping down the wall behind the unit.
  // An AC unit with no conduit always reads as a floating box.
  for (const sx of [-0.3, -0.22]) {
    const pipe = new THREE.CylinderGeometry(0.022, 0.022, 0.62, 5);
    pipe.translate(sx, -0.55, -0.24);
    parts.push(pipe);
  }
  const drain = new THREE.CylinderGeometry(0.032, 0.032, 0.78, 6);
  drain.rotateZ(0.12);
  drain.translate(0.34, -0.68, -0.24);
  parts.push(drain);
  return mergeAll(parts);
}

/**
 * Roof stair penthouse — a small box with a door opening and a cap. Built at
 * real-world scale (2.5 x 2.2 x 2.4 units) and never scaled with storey count:
 * a stairwell is a stairwell whether it sits on a 4-storey or a 12-storey block.
 * This is what breaks the flat-roof silhouette.
 */
function makeRoofStairGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const push = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y + h * 0.5, z);
    parts.push(g);
  };
  // Four walls with a front door gap (left jamb, right jamb, lintel)
  push(0.18, 2.2, 2.4, -1.16, 0, 0);
  push(0.18, 2.2, 2.4, 1.16, 0, 0);
  push(2.32, 2.2, 0.18, 0, 0, -1.11);
  // Front wall in two pieces + lintel above the door
  push(0.76, 2.2, 0.18, -0.78, 0, 1.11);
  push(0.76, 2.2, 0.18, 0.78, 0, 1.11);
  push(0.8, 0.7, 0.18, 0, 1.5, 1.11);
  // Cap slab overhanging slightly
  push(2.62, 0.16, 2.7, 0, 2.2, 0);
  return mergeAll(parts);
}

/**
 * Parapet wall unit: a 1-unit-long low wall with a gap in the middle. Placed
 * four times around a roof and stretched to the roof edge length; the gap
 * reads as the access opening every real parapet has.
 */
function makeRoofParapetGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const push = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y + h * 0.5, z);
    parts.push(g);
  };
  // Unit-length wall split into two halves with a central notch
  push(0.42, 1, 0.14, -0.29, 0, 0);
  push(0.42, 1, 0.14, 0.29, 0, 0);
  // Coping cap along the top
  push(0.44, 0.08, 0.2, -0.29, 1, 0);
  push(0.44, 0.08, 0.2, 0.29, 1, 0);
  return mergeAll(parts);
}

/**
 * Wall conduit: a vertical downpipe with two elbow collars. Unit height, so a
 * single geometry can be scaled to any storey count. Chongqing's wet climate
 * means every old block has these running down its facade.
 */
function makeConduitGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const pipe = new THREE.CylinderGeometry(0.035, 0.035, 1, 7);
  parts.push(pipe);
  for (const y of [-0.42, 0, 0.42]) {
    const collar = new THREE.CylinderGeometry(0.05, 0.05, 0.035, 7);
    collar.translate(0, y, 0);
    parts.push(collar);
  }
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

/** Unit taxi shell: lower body, cabin and roof sign, merged. Length = 1. */
function makeTaxiBodyGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const lower = new THREE.BoxGeometry(1, 0.26, 0.46);
  lower.translate(0, 0.16, 0);
  parts.push(lower);
  const cabin = new THREE.BoxGeometry(0.56, 0.24, 0.44);
  cabin.translate(-0.02, 0.4, 0);
  parts.push(cabin);
  const roofSign = new THREE.BoxGeometry(0.16, 0.09, 0.12);
  roofSign.translate(-0.02, 0.56, 0);
  parts.push(roofSign);
  return mergeAll(parts);
}

/** Unit taxi glazing, slightly inset from the cabin shell. */
function makeTaxiGlassGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const side = new THREE.BoxGeometry(0.5, 0.18, 0.46);
  side.translate(-0.02, 0.4, 0);
  parts.push(side);
  return mergeAll(parts);
}

/** Unit taxi wheels: four discs. */
function makeTaxiWheelGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const sx of [-0.3, 0.3]) {
    for (const sz of [-0.22, 0.22]) {
      const w = new THREE.CylinderGeometry(0.11, 0.11, 0.06, 8);
      w.rotateX(Math.PI * 0.5);
      w.translate(sx, 0.11, sz);
      parts.push(w);
    }
  }
  return mergeAll(parts);
}

/** Unit pedestrian body (coat), height 1 with the head supplied separately. */
function makePersonBodyGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const torso = new THREE.CylinderGeometry(0.085, 0.125, 0.56, 7);
  torso.translate(0, 0.36, 0);
  parts.push(torso);
  for (const sx of [-0.055, 0.055]) {
    const leg = new THREE.CylinderGeometry(0.042, 0.038, 0.34, 6);
    leg.translate(sx, 0.17, 0);
    parts.push(leg);
  }
  return mergeAll(parts);
}

/** Unit pedestrian head. */
function makePersonHeadGeo(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(0.095, 8, 6);
  g.translate(0, 0.74, 0);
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
export function mergeAll(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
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
  // `tiledWinTex` is the unlit variant[3]; using it for dim glass produced
  // pure black rectangles that read as holes rather than windows. A dim room
  // still shows its frame and a little furniture, so use a real window texture.
  const dimTex = windowTextures[2] ?? windowTextures[0];
  const glassMats = [
    new THREE.MeshStandardMaterial({
      map: windowTextures[0],
      emissiveMap: windowTextures[0],
      emissive: new THREE.Color(0xffb870),
      emissiveIntensity: 0.7,
      roughness: 0.35,
      side: THREE.DoubleSide,
    }),
    new THREE.MeshStandardMaterial({
      map: windowTextures[1] ?? windowTextures[0],
      emissiveMap: windowTextures[1] ?? windowTextures[0],
      emissive: new THREE.Color(0xbcd8ff),
      emissiveIntensity: 0.6,
      roughness: 0.3,
      side: THREE.DoubleSide,
    }),
    new THREE.MeshStandardMaterial({
      map: dimTex,
      emissiveMap: dimTex,
      emissive: new THREE.Color(0x7f8ea8),
      emissiveIntensity: 0.38,
      roughness: 0.4,
    }),
  ];
  const glassGeo = makeGlassGeo();
  kit.set('glassLit0', { geo: glassGeo, mat: glassMats[0] });
  kit.set('glassLit1', { geo: glassGeo, mat: glassMats[1] });
  kit.set('glassDim', { geo: glassGeo, mat: glassMats[2] });
  const glassWarmTex = windowTextures[4] ?? windowTextures[0];
  kit.set('glassLit2', {
    geo: glassGeo,
    mat: new THREE.MeshStandardMaterial({
      map: glassWarmTex,
      emissiveMap: glassWarmTex,
      emissive: new THREE.Color(0xffd9a0),
      emissiveIntensity: 0.68,
      roughness: 0.34,
      side: THREE.DoubleSide,
    }),
  });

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

  const roofConcrete = new THREE.MeshStandardMaterial({ color: 0x8c8579, roughness: 0.92 });
  kit.set('roofStair', { geo: makeRoofStairGeo(), mat: roofConcrete });
  kit.set('roofParapet', { geo: makeRoofParapetGeo(), mat: roofConcrete });

  kit.set('conduit', {
    geo: makeConduitGeo(),
    mat: new THREE.MeshStandardMaterial({ color: 0x4a4f55, roughness: 0.72, metalness: 0.35 }),
  });

  kit.set('tank', {
    geo: makeTankGeo(),
    mat: new THREE.MeshStandardMaterial({ color: 0xaeb6c0, roughness: 0.35, metalness: 0.7 }),
  });

  kit.set('taxiBody', {
    geo: makeTaxiBodyGeo(),
    mat: new THREE.MeshStandardMaterial({
      color: 0xd8b332,
      emissive: 0x6b4a10,
      emissiveIntensity: 0.4,
      roughness: 0.5,
      metalness: 0.15,
    }),
  });
  kit.set('taxiGlass', {
    geo: makeTaxiGlassGeo(),
    mat: new THREE.MeshStandardMaterial({ color: 0x18222e, roughness: 0.2, metalness: 0.5 }),
  });
  kit.set('taxiWheel', {
    geo: makeTaxiWheelGeo(),
    mat: new THREE.MeshStandardMaterial({ color: 0x0f1116, roughness: 0.9 }),
  });
  kit.set('personBody', {
    geo: makePersonBodyGeo(),
    mat: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }),
  });
  kit.set('personHead', {
    geo: makePersonHeadGeo(),
    mat: new THREE.MeshStandardMaterial({ color: 0xe0b491, roughness: 0.75 }),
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
    { text: '豆花饭', bg: '#3b2a1a', fg: '#ffe1a8', glow: '#ffb65c' },
    { text: '卤味烧烤', bg: '#4a1a14', fg: '#ffcf6a', glow: '#ff8a4a' },
    { text: '便民药房', bg: '#0e4a4a', fg: '#dcfffb', glow: '#5fe6d8' },
    { text: '麻将馆', bg: '#25205a', fg: '#ffe9c0', glow: '#b9a4ff' },
    { text: '老豆瓣抄手', bg: '#7a2418', fg: '#ffd98a', glow: '#ff9c5a' },
    { text: '美发造型', bg: '#203a4a', fg: '#d9f2ff', glow: '#74c9ff' },
    { text: '副食百货', bg: '#31441f', fg: '#f2ffd6', glow: '#a9e86e' },
    { text: '重庆啤酒', bg: '#123a63', fg: '#fff6d6', glow: '#6fc4ff' },
  ];

  // One material per sign so each keeps its own words. A single atlas texture would blur them.
  const makeSignMat = (tex: THREE.Texture, intensity = 0.85) =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: intensity,
      roughness: 0.5,
      // FrontSide: every sign faces local +Z (the facade side that faces the
      // diorama), so a camera behind the building sees the bare truss instead
      // of mirrored text.
      side: THREE.FrontSide,
    });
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
    kit.set(`sign${i}` as PartKey, { geo: signGeo, mat: makeSignMat(tex) });
  });

  // Projecting vertical neon signs (竖招) — the defining vertical accent of a Chongqing street.
  const vSignSpecs: Array<{ text: string; bg: string; fg: string; glow: string }> = [
    { text: '火锅', bg: '#7d1512', fg: '#ffd65a', glow: '#ff7a4a' },
    { text: '小面', bg: '#b47f1a', fg: '#fff0c0', glow: '#ffd27a' },
    { text: '茶馆', bg: '#2a2014', fg: '#e8c07a', glow: '#ffc46e' },
    { text: '旅馆', bg: '#152e52', fg: '#d8ecff', glow: '#6fb6ff' },
    { text: '网吧', bg: '#2a1650', fg: '#f0dcff', glow: '#b78dff' },
    { text: '药房', bg: '#0f3d38', fg: '#c8fff2', glow: '#4fe0c8' },
    { text: '麻将', bg: '#3a1a22', fg: '#ffd8b0', glow: '#ff9e6e' },
    { text: '烧烤', bg: '#5a1b10', fg: '#ffe3a0', glow: '#ff8a4a' },
  ];
  const vSignGeo = new THREE.PlaneGeometry(1, 1);
  vSignSpecs.forEach((spec, i) => {
    const tex = createSignTexture({
      text: spec.text,
      width: 128,
      height: 384,
      bg: spec.bg,
      fg: spec.fg,
      glow: spec.glow,
      border: spec.fg,
      vertical: true,
    });
    kit.set(`vsign${i}` as PartKey, { geo: vSignGeo, mat: makeSignMat(tex, 0.92) });
  });

  const awningGeo = makeAwningGeo();
  const awning = (color: number) => ({
    geo: awningGeo,
    mat: new THREE.MeshStandardMaterial({ color, roughness: 0.82, side: THREE.DoubleSide }),
  });
  kit.set('awningRed', awning(0x8e2b26));
  kit.set('awningBlue', awning(0x24466b));
  kit.set('awningGreen', awning(0x2f5a3d));
  kit.set('awningAmber', awning(0xa96822));

  return kit;
}

/**
 * Collects per-part instance matrices, then emits one InstancedMesh per part.
 * Two passes are required because InstancedMesh needs its count up front.
 */
export class InstanceCollector {
  private buckets = new Map<string, { matrices: THREE.Matrix4[]; colors: (THREE.Color | null)[] }>();

  add(key: string, matrix: THREE.Matrix4, color?: THREE.Color): void {
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = { matrices: [], colors: [] };
      this.buckets.set(key, bucket);
    }
    bucket.matrices.push(matrix.clone());
    bucket.colors.push(color ? color.clone() : null);
  }

  build(kit: Map<PartKey, PartSpec>, group: THREE.Group): { meshes: number; instances: number } {
    let meshes = 0;
    let instances = 0;
    for (const [key, bucket] of this.buckets) {
      const spec = kit.get(key as PartKey);
      const count = bucket.matrices.length;
      if (!spec || count === 0) continue;

      const mesh = new THREE.InstancedMesh(spec.geo, spec.mat, count);
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      for (let i = 0; i < count; i++) mesh.setMatrixAt(i, bucket.matrices[i]);
      mesh.instanceMatrix.needsUpdate = true;

      // Per-instance tint when any instance asked for one (pedestrian coats)
      if (bucket.colors.some((c) => c !== null)) {
        const attr = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
        for (let i = 0; i < count; i++) {
          const c = bucket.colors[i] ?? new THREE.Color(1, 1, 1);
          attr.setXYZ(i, c.r, c.g, c.b);
        }
        mesh.instanceColor = attr;
        mesh.instanceColor.needsUpdate = true;
      }

      mesh.castShadow = false;
      mesh.receiveShadow = false;
      group.add(mesh);
      meshes += 1;
      instances += count;
    }
    return { meshes, instances };
  }

  partCount(): number {
    let n = 0;
    for (const bucket of this.buckets.values()) n += bucket.matrices.length;
    return n;
  }
}

/**
 * Merge every mesh in a group into one mesh per material.
 *
 * A hand-built block like `buildApartmentBlock` is ~150 separate meshes (window
 * panes, cage bars, AC shelves, floor ledges). Twenty of those would be 3000
 * draw calls. Merging by material collapses each block to roughly the number of
 * materials it uses, which is what makes fine-grained blocks affordable at
 * street scale at all.
 */
export function mergeStaticGroup(root: THREE.Group): THREE.Group {
  root.updateMatrixWorld(true);

  const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();

  /** A node is only baked if it and every ancestor are visible. */
  const effectivelyVisible = (node: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = node;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  };

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    // Snow caps and other toggled-off props live in hidden groups; baking them
    // in would freeze them visible forever.
    if (!effectivelyVisible(mesh)) return;

    const src = mesh.geometry as THREE.BufferGeometry;
    const posAttr = src.getAttribute('position');
    if (!posAttr) return;

    // Bake the world transform into the vertices
    const baked = src.clone();
    baked.applyMatrix4(mesh.matrixWorld);

    // Normalise attribute sets: mergeGeometries refuses mismatched attributes
    const norm = new THREE.BufferGeometry();
    norm.setAttribute('position', baked.getAttribute('position') as THREE.BufferAttribute);
    const nrm = baked.getAttribute('normal');
    norm.setAttribute(
      'normal',
      nrm ? (nrm as THREE.BufferAttribute) : new THREE.BufferAttribute(new Float32Array(posAttr.count * 3), 3)
    );
    const uv = baked.getAttribute('uv');
    norm.setAttribute(
      'uv',
      uv ? (uv as THREE.BufferAttribute) : new THREE.BufferAttribute(new Float32Array(posAttr.count * 2), 2)
    );
    // mergeGeometries requires the index attribute to be present on EVERY input
    // or on none. Plane/ExtrudeGeometry are indexed, hand-built buffers are not,
    // so synthesise a sequential index for the unindexed ones.
    const index = baked.getIndex();
    if (index) {
      norm.setIndex(index as THREE.BufferAttribute);
    } else {
      const seq = new Uint32Array(posAttr.count);
      for (let i = 0; i < posAttr.count; i++) seq[i] = i;
      norm.setIndex(new THREE.BufferAttribute(seq, 1));
    }

    const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    let bucket = byMaterial.get(mat);
    if (!bucket) {
      bucket = [];
      byMaterial.set(mat, bucket);
    }
    bucket.push(norm);
    baked.dispose();
  });

  const out = new THREE.Group();
  for (const [material, geos] of byMaterial) {
    if (geos.length === 0) continue;
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = true;
    out.add(mesh);
  }
  return out;
}
