import * as THREE from 'three';
import { mergeAll } from './facadeKit';
import { decorateRooftop } from './rooftopClutter';

/**
 * Named block archetypes for the city around the diorama.
 *
 * A parametric generator (`buildApartmentBlock`) yields "a box with a window
 * grid" no matter how its sliders move — every block ends up a nameless slab,
 * which is exactly what makes a skyline read as background scenery. A real
 * neighbourhood reads because each building has a *type* you can name from a
 * moving car: the open-corridor dormitory, the shop-house with its sign, the
 * unit block with its stair core.
 *
 * So each archetype below is written by hand, the same way the hero diaojiaolou
 * is. They share a material set, so `mergeStaticGroup` can still collapse a
 * street of them into a handful of draw calls.
 */

export interface BlockMaterialSet {
  wall: THREE.Material;
  wallAlt: THREE.Material;
  concrete: THREE.Material;
  glass: THREE.Material[];
  cage: THREE.Material;
  ac: THREE.Material;
  steel: THREE.Material;
  wood: THREE.Material;
  /**
   * Optional alternate wall sheets. Each block picks one by its own seed, so a
   * row of blocks no longer shares a single repeating brick texture.
   */
  wallSheets?: THREE.Material[];
  /** Optional per-block concrete/roof-slab variants (light, sand, cool grey, weathered). */
  concreteSheets?: THREE.Material[];
  sign: THREE.Material[];
  /** Projecting vertical neon signs (竖招). */
  vsign?: THREE.Material[];
  /** Striped/canvas awning fabrics (shop-houses & kit blocks). */
  awning?: THREE.Material[];
  roof: THREE.Material;
  tank: THREE.Material;
  cloth: THREE.Material[];
  /** Rooftop clutter: corrugated sheet, rust, laundry */
  sheet: THREE.Material;
  rust: THREE.Material;
  laundry: THREE.Material;
  /** Optional rooftop planter foliage. */
  planter?: THREE.Material;
}

/** Picks a lit window variant for a block (skips the dim index 3). */
function pickGlass(glass: THREE.Material[], rnd: () => number): THREE.Material {
  if (!glass.length) return new THREE.MeshStandardMaterial({ color: 0x555555 });
  const lit = glass.filter((_, i) => i !== 3);
  const pool = lit.length ? lit : glass;
  return pool[Math.floor(rnd() * pool.length)];
}

function pickSign(signs: THREE.Material[] | undefined, rnd: () => number): THREE.Material | null {
  if (!signs || !signs.length) return null;
  return signs[Math.floor(rnd() * signs.length)];
}

function pickConcrete(mats: BlockMaterialSet, rnd: () => number): THREE.Material {
  const pool = mats.concreteSheets;
  return pool && pool.length ? pool[Math.floor(rnd() * pool.length)] : mats.concrete;
}

export interface BlockPlacement {
  x: number;
  z: number;
  baseY: number;
  yaw: number;
  seed: number;
  mats: BlockMaterialSet;
}

/** Deterministic per-block RNG (mulberry32). */
function makeRnd(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Divides a facade into bays of UNEQUAL width.
 *
 * Every archetype used `Math.round(span / targetW)` identical bays, so windows
 * landed on a perfectly even grid — at three blocks distance that regularity is
 * the single strongest "this is generated" cue, stronger than any missing
 * detail. Real bays vary because the lots did: a 2.6 m shopfront next to a
 * 4.1 m one, a stair core squeezed in where a wall used to be.
 *
 * Weights are drawn 0.62x-1.38x of the target and normalised back to the span,
 * so the block still fills its footprint exactly.
 */
export function irregularBays(
  span: number,
  targetW: number,
  rnd: () => number
): Array<{ cx: number; w: number }> {
  const count = Math.max(2, Math.round(span / targetW));
  const weights: number[] = [];
  let sum = 0;
  for (let i = 0; i < count; i += 1) {
    const w = 0.62 + rnd() * 0.76;
    weights.push(w);
    sum += w;
  }
  const bays: Array<{ cx: number; w: number }> = [];
  let cursor = -span * 0.5;
  for (let i = 0; i < count; i += 1) {
    const w = (weights[i] / sum) * span;
    bays.push({ cx: cursor + w * 0.5, w });
    cursor += w;
  }
  return bays;
}

/** Box helper that pushes geometry straight into a merge list. */
function box(
  parts: THREE.BufferGeometry[],
  w: number, h: number, d: number,
  x: number, y: number, z: number
) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y + h * 0.5, z);
  parts.push(g);
}

/**
 * Security cage built from thin bars, NOT a solid slab.
 *
 * These were `box(cageParts, winW + 0.16, 1.46, 0.4, ...)` — a solid dark plate
 * the size of the window, sitting 0.22 m proud of it. With 62% of windows
 * caged, most of the facade read as a grid of black rectangles: the "black
 * hole windows" were never the glass, they were the cages in front of it.
 * Real cages are 4 mm bar at ~12 cm pitch and transmit most of the light.
 */
function cageBars(
  parts: THREE.BufferGeometry[],
  w: number,
  h: number,
  d: number,
  cx: number,
  cy: number,
  cz: number
): void {
  const bar = 0.045;
  const push = (bw: number, bh: number, bd: number, px: number, py: number, pz: number) => {
    const g = new THREE.BoxGeometry(bw, bh, bd);
    g.translate(px, py, pz);
    parts.push(g);
  };
  const front = cz + d * 0.5;
  // Outer frame
  push(w, bar, bar, cx, cy + h * 0.5, front);
  push(w, bar, bar, cx, cy - h * 0.5, front);
  push(bar, h, bar, cx - w * 0.5, cy, front);
  push(bar, h, bar, cx + w * 0.5, cy, front);
  // Vertical bars at ~1/6 pitch
  for (let i = 1; i <= 5; i += 1) {
    push(bar, h, bar, cx - w * 0.5 + (i / 6) * w, cy, front);
  }
  // One horizontal belt bar
  push(w, bar * 0.8, bar * 0.8, cx, cy, front);
  // Side returns back to the wall
  for (const sx of [-1, 1]) {
    push(bar, bar, d, cx + sx * w * 0.5, cy + h * 0.5, cz);
    push(bar, bar, d, cx + sx * w * 0.5, cy - h * 0.5, cz);
  }
}

/**
 * 老式筒子楼 — open-corridor dormitory.
 *
 * The defining feature is the continuous access balcony: a 1.3 m slab running
 * the full length of every storey, with doors and cooking counters opening onto
 * it and washing hung over the rail. This is the single most common 1980s
 * residential form in Chongqing's old districts, and it is instantly legible
 * from its silhouette alone — something a punched-window grid never is.
 */
export function buildCorridorBlock(
  place: BlockPlacement,
  opts: { length: number; depth: number; floors: number; floorHeight: number }
): THREE.Group {
  const { mats } = place;
  const rnd = makeRnd(place.seed);
  /** Per-block brick sheet — alternates break the tiling repetition. */
  const wallMat = mats.wallSheets && mats.wallSheets.length
    ? mats.wallSheets[Math.floor(rnd() * mats.wallSheets.length)]
    : mats.wall;
  const glassMat = pickGlass(mats.glass, rnd);
  const concreteMat = pickConcrete(mats, rnd);
  const g = new THREE.Group();
  const { length: L, depth: D, floors, floorHeight: FH } = opts;
  const bodyH = floors * FH;

  const bodyParts: THREE.BufferGeometry[] = [];
  const concreteParts: THREE.BufferGeometry[] = [];
  const steelParts: THREE.BufferGeometry[] = [];
  const cageParts: THREE.BufferGeometry[] = [];
  const acParts: THREE.BufferGeometry[] = [];
  const litParts: THREE.BufferGeometry[] = [];

  // ---- Main mass, set back to leave room for the corridor ----
  const corridor = 1.35;
  box(bodyParts, L, bodyH, D, 0, 0, -corridor * 0.5);

  // ---- Per-storey open corridor: slab + railing ----
  for (let f = 0; f < floors; f++) {
    const y = f * FH;
    // Slab
    box(concreteParts, L + 0.2, 0.12, corridor, 0, y + 0.02, D * 0.5 - corridor * 0.5);
    // Kerb along the slab edge
    box(concreteParts, L + 0.2, 0.1, 0.1, 0, y + 0.13, D * 0.5 + 0.02);

    // Railing: top rail, mid rail, balusters
    const zRail = D * 0.5 + 0.02;
    box(steelParts, L + 0.2, 0.05, 0.05, 0, y + 1.02, zRail);
    box(steelParts, L + 0.2, 0.04, 0.04, 0, y + 0.58, zRail);
    const posts = Math.max(3, Math.round(L / 1.1));
    for (let i = 0; i <= posts; i++) {
      const px = -L * 0.5 + (L / posts) * i;
      box(steelParts, 0.04, 1.02, 0.04, px, y + 0.1, zRail);
    }
  }

  // ---- Per-unit doors, windows and cooking counters ----
  // Unequal units: a corridor block's flats are whatever the original lots
  // were, never an even 3.3 m pitch.
  const bays = irregularBays(L, 3.3, rnd);
  for (let f = 0; f < floors; f++) {
    const y = f * FH;
    for (let u = 0; u < bays.length; u++) {
      const bay = bays[u];
      const unitW = bay.w;
      const ux = bay.cx + (rnd() - 0.5) * bay.w * 0.12;
      const wallZ = D * 0.5 - corridor * 0.5 + 0.02;

      // Door (dark timber) on the corridor wall
      box(steelParts, 0.16, 2.05, 0.06, ux - unitW * 0.28, y + 0.14, wallZ);
      box(bodyParts, 0.86, 2.05, 0.04, ux - unitW * 0.28, y + 0.14, wallZ + 0.02);

      // Window beside the door — the lit element at night.
      //
      // The pane used to be a box in `bodyParts`, i.e. filled with the *wall*
      // material: every corridor-block window was literally a brick rectangle
      // painted where glass should be, which is why these blocks had no lit
      // windows at all while the shop-houses next door glowed. Glass goes in
      // its own bucket so it can carry the window material and emissive.
      const winW = Math.min(1.55, unitW * (0.36 + rnd() * 0.16));
      box(steelParts, winW + 0.12, 1.42, 0.07, ux + unitW * 0.18, y + FH * 0.42, wallZ + 0.01);
      box(litParts, winW, 1.3, 0.05, ux + unitW * 0.18, y + FH * 0.42 + 0.06, wallZ + 0.075);
      // Some families brick the window up for storage — blank patches are as
      // much a part of these facades as the glass is.
      if (rnd() < 0.16) {
        box(concreteParts, winW + 0.04, 1.36, 0.04, ux + unitW * 0.18, y + FH * 0.42, wallZ + 0.065);
      }

      // Cooking counter tucked by the door
      if (rnd() < 0.55) {
        box(concreteParts, 0.62, 0.82, 0.5, ux + unitW * 0.05, y + 0.12, wallZ + 0.3);
        // Flue pipe up the wall
        box(steelParts, 0.07, 1.6, 0.07, ux + unitW * 0.05, y + 0.95, wallZ + 0.06);
      }

      // Washing hung over the rail
      if (rnd() < 0.5) {
        const n = 1 + Math.floor(rnd() * 3);
        for (let k = 0; k < n; k++) {
          const cx = ux - unitW * 0.3 + rnd() * unitW * 0.7;
          box(steelParts, 0.03, 0.03, 0.9, cx, y + 1.35, zRailFor(D, corridor) - 0.35);
          box(concreteParts, 0.34, 0.4 + rnd() * 0.2, 0.02, cx, y + 0.95, zRailFor(D, corridor) - 0.5);
        }
      }

      // Security cage on some windows
      if (rnd() < 0.62) {
        cageBars(cageParts, winW + 0.10, 1.4, 0.38, ux + unitW * 0.18,
          y + FH * 0.42 + 0.65, D * 0.5 - corridor * 0.5 + 0.22);
      }

      // AC hung under the slab
      if (rnd() < 0.34 && f > 0) {
        box(acParts, 0.92, 0.62, 0.5, ux + unitW * 0.3, y - 0.55, D * 0.5 - corridor * 0.5 + 0.2);
      }
    }
  }

  // ---- Stair core punched through one end (left or right, per block) ----
  const coreW = 2.5;
  const coreD = 3.0;
  const coreX = (rnd() < 0.5 ? -1 : 1) * (L * 0.5 - coreW * 0.5);
  box(bodyParts, coreW, bodyH + 1.9, coreD, coreX, 0, -D * 0.5 + coreD * 0.5 + 0.2);
  // Vertical slot window on the stair core
  for (let f = 0; f < floors; f++) {
    box(steelParts, coreW * 0.34, 1.1, 0.06, coreX, f * FH + 0.8, coreD * 0.5 + 0.22 - D * 0.5 + 0.2);
    box(litParts, coreW * 0.26, 0.98, 0.05, coreX, f * FH + 0.86, coreD * 0.5 + 0.26 - D * 0.5 + 0.2);
  }

  // ---- Roof: parapet, two tanks, stair penthouse ----
  const roofY = bodyH;
  box(concreteParts, L + 0.3, 0.14, D + 0.3, 0, roofY, -corridor * 0.5);
  box(concreteParts, L + 0.3, 0.5, 0.12, 0, roofY + 0.14, D * 0.5 - corridor * 0.5 - 0.05);
  box(concreteParts, L + 0.3, 0.5, 0.12, 0, roofY + 0.14, -D * 0.5 - corridor * 0.5 + 0.05);
  const tankXs = rnd() < 0.45 ? [L * (rnd() - 0.5) * 0.5] : [-L * 0.28, L * (0.08 + rnd() * 0.16)];
  for (const tx of tankXs) {
    const t = new THREE.CylinderGeometry(0.52, 0.52, 1.2, 12);
    t.translate(tx, roofY + 0.74, -corridor * 0.5 - D * 0.18 + (rnd() - 0.5) * 0.8);
    concreteParts.push(t);
  }

  // ---- Assemble ----------------------------------------------------------
  g.add(new THREE.Mesh(mergeAll(bodyParts), wallMat));
  g.add(new THREE.Mesh(mergeAll(concreteParts), concreteMat));
  g.add(new THREE.Mesh(mergeAll(steelParts), mats.steel));
  // Glass panes were missing entirely from this archetype — assemble them or
  // the corridor blocks stay dark while every neighbouring block is lit.
  if (litParts.length) g.add(new THREE.Mesh(mergeAll(litParts), glassMat));
  if (cageParts.length) g.add(new THREE.Mesh(mergeAll(cageParts), mats.cage));
  if (acParts.length) g.add(new THREE.Mesh(mergeAll(acParts), mats.ac));


  // Rooftop clutter — what actually makes a skyline look inhabited
  decorateRooftop(g, {
    width: L,
    depth: D,
    roofY: bodyH,
    seed: place.seed + 17,
    density: 0.5 + rnd() * 0.45,
    mats: {
      sheet: mats.sheet,
      rust: mats.rust,
      tank: mats.tank,
      wood: mats.wood,
      cloth: mats.laundry,
      steel: mats.steel,
      concrete: concreteMat,
      lit: glassMat,
      billboard: mats.sign,
      planter: mats.planter,
    },
  });

  g.position.set(place.x, place.baseY, place.z);
  g.rotation.y = place.yaw;
  return g;
}

const zRailFor = (D: number, corridor: number) => D * 0.5 + 0.02;

/**
 * 底商住宅楼 — shop-house.
 *
 * Ground floor is a row of shopfronts with glowing signs, awnings and lit
 * interiors; the storeys above are plain flats. Almost every street corner in
 * the old city is one of these, and the lit ground floor is what gives a night
 * street its life — a feature a uniform residential grid cannot produce.
 */
export function buildShopHouse(
  place: BlockPlacement,
  opts: { width: number; depth: number; floors: number; floorHeight: number }
): THREE.Group {
  const { mats } = place;
  const rnd = makeRnd(place.seed);
  /** Per-block brick sheet — alternates break the tiling repetition. */
  const wallMat = mats.wallSheets && mats.wallSheets.length
    ? mats.wallSheets[Math.floor(rnd() * mats.wallSheets.length)]
    : mats.wall;
  const glassMat = pickGlass(mats.glass, rnd);
  const concreteMat = pickConcrete(mats, rnd);
  const awningPool = mats.awning && mats.awning.length ? mats.awning : [mats.ac];
  const g = new THREE.Group();
  const { width: W, depth: D, floors, floorHeight: FH } = opts;
  const shopH = 3.6;
  const bodyH = shopH + (floors - 1) * FH;

  const bodyParts: THREE.BufferGeometry[] = [];
  const concreteParts: THREE.BufferGeometry[] = [];
  const steelParts: THREE.BufferGeometry[] = [];
  const cageParts: THREE.BufferGeometry[] = [];
  const acParts: THREE.BufferGeometry[] = [];
  const litParts: THREE.BufferGeometry[] = [];

  // Upper mass
  box(bodyParts, W, bodyH, D, 0, 0, 0);

  // ---- Ground floor: shop openings ----
  const shops = Math.max(1, Math.round(W / 4.2));
  const shopW = W / shops;
  for (let s = 0; s < shops; s++) {
    const sx = -W * 0.5 + shopW * (s + 0.5);
    const openW = shopW * 0.72;
    const openH = 2.5;

    // Lit interior recessed behind the frontage
    box(litParts, openW, openH, 0.1, sx, 0.15, D * 0.5 - 0.55);
    // Timber frame around the opening
    box(steelParts, openW + 0.2, 0.16, 0.14, sx, 0.12, D * 0.5 - 0.02);
    box(steelParts, 0.14, openH + 0.3, 0.14, sx - openW * 0.5 - 0.07, 0.12, D * 0.5 - 0.02);
    box(steelParts, 0.14, openH + 0.3, 0.14, sx + openW * 0.5 + 0.07, 0.12, D * 0.5 - 0.02);

    // Roller shutter half down on some shops
    if (rnd() < 0.3) {
      box(concreteParts, openW, openH * 0.45, 0.06, sx, 0.15 + openH * 0.55, D * 0.5 - 0.06);
    }
  }

  // ---- Upper storeys: balconies, windows, AC ----
  // Bays are unequal (see irregularBays): equal spacing is the loudest
  // generated-looking cue at this distance.
  const bays = irregularBays(W, 3.6, rnd);
  for (let f = 1; f < floors; f++) {
    const y = shopH + (f - 1) * FH;
    for (let u = 0; u < bays.length; u++) {
      const bay = bays[u];
      // Nudge the opening off the bay centre and vary its width — even a bay
      // grid looks organic once the pane inside it is not centred.
      const ux = bay.cx + (rnd() - 0.5) * bay.w * 0.14;
      const winW = Math.min(1.7, bay.w * (0.38 + rnd() * 0.2));

      // Window
      box(steelParts, winW + 0.14, 1.5, 0.08, ux, y + FH * 0.4, D * 0.5 + 0.02);
      box(litParts, winW, 1.34, 0.06, ux, y + FH * 0.4 + 0.08, D * 0.5 + 0.05);

      // Occasionally the opening is bricked up or boarded — real streets have
      // far more blank wall than a generator ever draws.
      if (rnd() < 0.14) {
        box(concreteParts, winW + 0.06, 1.42, 0.05, ux, y + FH * 0.4, D * 0.5 + 0.04);
      }

      // Enclosed balcony every other storey
      if (f % 2 === 1) {
        const bw = bay.w * (0.72 + rnd() * 0.14);
        box(concreteParts, bw, 0.14, 0.9, ux, y + 0.1, D * 0.5 + 0.45);
        box(litParts, bw * 0.94, 1.15, 0.06, ux, y + 0.24, D * 0.5 + 0.86);
        box(steelParts, bw, 0.08, 0.08, ux, y + 1.42, D * 0.5 + 0.86);
      }

      if (rnd() < 0.55) {
        cageBars(cageParts, winW + 0.10, 1.44, 0.4, ux,
          y + FH * 0.4 + 0.75, D * 0.5 + 0.24);
      }
      if (rnd() < 0.38) {
        box(acParts, 0.9, 0.6, 0.48, ux + bay.w * 0.34, y + 0.6, D * 0.5 + 0.2);
      }
    }
  }

  // ---- Roof ----
  const roofY = bodyH;
  box(concreteParts, W + 0.28, 0.14, D + 0.28, 0, roofY, 0);
  box(concreteParts, W + 0.28, 0.46, 0.12, 0, roofY + 0.14, D * 0.5 - 0.05);
  box(concreteParts, W + 0.28, 0.46, 0.12, 0, roofY + 0.14, -D * 0.5 + 0.05);
  const tank = new THREE.CylinderGeometry(0.5, 0.5, 1.1, 12);
  tank.translate(W * 0.2, roofY + 0.7, -D * 0.2);
  concreteParts.push(tank);

  g.add(new THREE.Mesh(mergeAll(bodyParts), wallMat));
  g.add(new THREE.Mesh(mergeAll(concreteParts), concreteMat));
  g.add(new THREE.Mesh(mergeAll(steelParts), mats.steel));
  g.add(new THREE.Mesh(mergeAll(litParts), glassMat));
  if (cageParts.length) g.add(new THREE.Mesh(mergeAll(cageParts), mats.cage));
  if (acParts.length) g.add(new THREE.Mesh(mergeAll(acParts), mats.ac));

  // ---- Illuminated sign band above the shopfronts ----
  const signMat = pickSign(mats.sign, rnd);
  if (signMat) {
    const signW = W * (0.66 + rnd() * 0.2);
    const signGeo = new THREE.PlaneGeometry(signW, signW * 0.2);
    signGeo.translate((rnd() - 0.5) * W * 0.1, shopH - 0.42, D * 0.5 + 0.1);
    g.add(new THREE.Mesh(signGeo, signMat));
  }

  // ---- Awning over one or two shops (colour chosen per building) ----
  const awningMat = awningPool[Math.floor(rnd() * awningPool.length)];
  const awningCount = shops > 1 && rnd() < 0.5 ? 2 : 1;
  for (let a = 0; a < awningCount; a++) {
    const ax = a === 0 ? -W * 0.25 : W * 0.25;
    const aMat = a === 0 ? awningMat : awningPool[Math.floor(rnd() * awningPool.length)];
    const awningGeo = new THREE.BoxGeometry(shopW * (0.62 + rnd() * 0.18), 0.06, 1.3 + rnd() * 0.3);
    awningGeo.rotateX(-0.3);
    awningGeo.translate(ax + (rnd() - 0.5) * 0.4, shopH - 0.95, D * 0.5 + 0.7);
    g.add(new THREE.Mesh(awningGeo, aMat));
  }

  // ---- Vertical neon sign (竖招) projecting at one edge ----
  const vSignMat = pickSign(mats.vsign, rnd);
  if (vSignMat && rnd() < 0.72) {
    const vh = 2.2 + rnd() * 1.6;
    const vx = (rnd() < 0.5 ? -1 : 1) * (W * 0.5 - 0.75);
    const vy = shopH + 0.25 + rnd() * 0.6;
    box(steelParts, 0.78, vh + 0.14, 0.12, vx, vy - 0.07, D * 0.5 + 0.02);
    const vPlane = new THREE.PlaneGeometry(0.66, vh);
    vPlane.translate(vx, vy + vh * 0.5, D * 0.5 + 0.1);
    g.add(new THREE.Mesh(vPlane, vSignMat));
  }


  decorateRooftop(g, {
    width: W,
    depth: D,
    roofY: bodyH,
    seed: place.seed + 23,
    density: 0.38 + rnd() * 0.42,
    mats: {
      sheet: mats.sheet,
      rust: mats.rust,
      tank: mats.tank,
      wood: mats.wood,
      cloth: mats.laundry,
      steel: mats.steel,
      concrete: concreteMat,
      lit: glassMat,
      billboard: mats.sign,
      planter: mats.planter,
    },
  });

  g.position.set(place.x, place.baseY, place.z);
  g.rotation.y = place.yaw;
  return g;
}

/**
 * 单元楼 — stair-core walk-up with enclosed balconies.
 *
 * A central stair core projects past the facade, two flats per landing, and the
 * balconies are glassed in (Chongqing's humidity pushes everyone to close them).
 * The projecting core is the recognisable silhouette.
 */
export function buildStairCoreBlock(
  place: BlockPlacement,
  opts: { width: number; depth: number; floors: number; floorHeight: number }
): THREE.Group {
  const { mats } = place;
  const rnd = makeRnd(place.seed);
  /** Per-block brick sheet — alternates break the tiling repetition. */
  const wallMat = mats.wallSheets && mats.wallSheets.length
    ? mats.wallSheets[Math.floor(rnd() * mats.wallSheets.length)]
    : mats.wall;
  const glassMat = pickGlass(mats.glass, rnd);
  const concreteMat = pickConcrete(mats, rnd);
  const g = new THREE.Group();
  const { width: W, depth: D, floors, floorHeight: FH } = opts;
  const bodyH = floors * FH;

  const bodyParts: THREE.BufferGeometry[] = [];
  const concreteParts: THREE.BufferGeometry[] = [];
  const steelParts: THREE.BufferGeometry[] = [];
  const litParts: THREE.BufferGeometry[] = [];
  const cageParts: THREE.BufferGeometry[] = [];
  const acParts: THREE.BufferGeometry[] = [];

  box(bodyParts, W, bodyH, D, 0, 0, 0);

  // Projecting stair core: centred on most blocks, shoved to one corner on others
  // so rows never repeat the same silhouette.
  const coreW = 2.4;
  const coreD = 1.5;
  const coreOff = rnd() < 0.45
    ? (rnd() < 0.5 ? -1 : 1) * (W * 0.5 - coreW * 0.5 - 0.45)
    : (rnd() - 0.5) * W * 0.28;
  box(bodyParts, coreW, bodyH + 1.6, coreD, coreOff, 0, D * 0.5 + coreD * 0.5 - 0.1);
  for (let f = 0; f < floors; f++) {
    // Stair window: a vertical slot per landing
    box(steelParts, coreW * 0.5, 1.2, 0.06, coreOff, f * FH + 0.9, D * 0.5 + coreD - 0.06);
    box(litParts, coreW * 0.36, 1.0, 0.05, coreOff, f * FH + 1.0, D * 0.5 + coreD - 0.02);
  }

  // Two flats per storey, flanking the core.
  //
  // These used to be exactly symmetrical (`fx = side * fixed`) with identical
  // balcony widths, which reads as a stamped unit the moment you see two
  // buildings together. Each side now draws its own width and offset, and one
  // side may skip the balcony entirely (a flat that was never glazed in).
  for (let f = 0; f < floors; f++) {
    const y = f * FH;
    for (const side of [-1, 1]) {
      const flank = W * 0.5 - coreW * 0.5;
      const fx = side * (coreW * 0.5 + flank * (0.38 + rnd() * 0.26));

      // Enclosed balcony (glazed), the signature of a lived-in walk-up
      const bw = Math.min(2.7, (W - coreW) * (0.34 + rnd() * 0.16));
      const overlapsCore = Math.abs(fx - coreOff) < coreW * 0.5 + bw * 0.45;
      const hasBalcony = rnd() < 0.86 && !overlapsCore;
      if (hasBalcony) {
        box(concreteParts, bw, 0.14, 0.95, fx, y + 0.1, D * 0.5 + 0.42);
        box(litParts, bw * 0.94, 1.25, 0.06, fx, y + 0.24, D * 0.5 + 0.82);
        box(steelParts, bw, 0.06, 0.06, fx, y + 1.48, D * 0.5 + 0.82);
        // Side cheeks
        box(concreteParts, 0.08, 1.4, 0.95, fx - bw * 0.5, y + 0.1, D * 0.5 + 0.42);
        box(concreteParts, 0.08, 1.4, 0.95, fx + bw * 0.5, y + 0.1, D * 0.5 + 0.42);
      }

      // Rear/side windows (skipped where they would cut into the stair tower)
      const winW = Math.min(1.5, bw * 0.8);
      if (!overlapsCore) {
        box(steelParts, winW + 0.14, 1.4, 0.08, fx, y + FH * 0.55, D * 0.5 + 0.02);
        box(litParts, winW, 1.26, 0.06, fx, y + FH * 0.55 + 0.07, D * 0.5 + 0.05);

        if (rnd() < 0.6) {
          cageBars(cageParts, winW + 0.10, 1.34, 0.38, fx,
            y + FH * 0.55 + 0.63, D * 0.5 + 0.22);
        }
        if (rnd() < 0.45) {
          box(acParts, 0.88, 0.58, 0.46, fx + side * bw * 0.62, y + 0.5, D * 0.5 + 0.18);
        }
      }
    }
  }

  // Roof
  const roofY = bodyH;
  box(concreteParts, W + 0.26, 0.14, D + 0.26, 0, roofY, 0);
  box(concreteParts, W + 0.26, 0.48, 0.12, 0, roofY + 0.14, D * 0.5 - 0.05);
  box(concreteParts, W + 0.26, 0.48, 0.12, 0, roofY + 0.14, -D * 0.5 + 0.05);
  const tank = new THREE.CylinderGeometry(0.48, 0.48, 1.05, 12);
  tank.translate(-W * 0.22, roofY + 0.68, -D * 0.15);
  concreteParts.push(tank);

  // Optional corner vertical neon sign on some blocks
  const vSignMat = pickSign(mats.vsign, rnd);
  if (vSignMat && rnd() < 0.55) {
    const vh = 2.4 + rnd() * 1.8;
    const vx = (rnd() < 0.5 ? -1 : 1) * (W * 0.5 - 0.75);
    const vy = FH * 1.1 + rnd() * 1.2;
    box(steelParts, 0.78, vh + 0.14, 0.12, vx, vy - 0.07, D * 0.5 + 0.02);
    const vPlane = new THREE.PlaneGeometry(0.66, vh);
    vPlane.translate(vx, vy + vh * 0.5, D * 0.5 + 0.1);
    g.add(new THREE.Mesh(vPlane, vSignMat));
  }

  g.add(new THREE.Mesh(mergeAll(bodyParts), wallMat));
  g.add(new THREE.Mesh(mergeAll(concreteParts), concreteMat));
  g.add(new THREE.Mesh(mergeAll(steelParts), mats.steel));
  g.add(new THREE.Mesh(mergeAll(litParts), glassMat));
  if (cageParts.length) g.add(new THREE.Mesh(mergeAll(cageParts), mats.cage));
  if (acParts.length) g.add(new THREE.Mesh(mergeAll(acParts), mats.ac));


  decorateRooftop(g, {
    width: W,
    depth: D,
    roofY: bodyH,
    seed: place.seed + 23,
    density: 0.42 + rnd() * 0.42,
    mats: {
      sheet: mats.sheet,
      rust: mats.rust,
      tank: mats.tank,
      wood: mats.wood,
      cloth: mats.laundry,
      steel: mats.steel,
      concrete: concreteMat,
      lit: glassMat,
      billboard: mats.sign,
      planter: mats.planter,
    },
  });

  g.position.set(place.x, place.baseY, place.z);
  g.rotation.y = place.yaw;
  return g;
}

/**
 * 凸窗塔楼 — glazed bay-window tower / 1990s corner block.
 *
 * A narrow tower whose facade is a stack of projecting glazed bay windows,
 * crowned by a steel-framed roof billboard and flanked by a tall vertical
 * neon sign. Gives the skyline a tall landmark silhouette that neither the
 * slab corridor blocks nor the stair-core walk-ups provide.
 */
export function buildBayTowerBlock(
  place: BlockPlacement,
  opts: { width: number; depth: number; floors: number; floorHeight: number }
): THREE.Group {
  const { mats } = place;
  const rnd = makeRnd(place.seed);
  const wallMat = mats.wallSheets && mats.wallSheets.length
    ? mats.wallSheets[Math.floor(rnd() * mats.wallSheets.length)]
    : mats.wall;
  const glassMat = pickGlass(mats.glass, rnd);
  const concreteMat = pickConcrete(mats, rnd);
  const g = new THREE.Group();
  const { width: W, depth: D, floors, floorHeight: FH } = opts;
  const shopH = 3.4;
  const upper = Math.max(1, floors - 1);
  const bodyH = shopH + upper * FH;

  const bodyParts: THREE.BufferGeometry[] = [];
  const concreteParts: THREE.BufferGeometry[] = [];
  const steelParts: THREE.BufferGeometry[] = [];
  const litParts: THREE.BufferGeometry[] = [];
  const cageParts: THREE.BufferGeometry[] = [];
  const acParts: THREE.BufferGeometry[] = [];

  box(bodyParts, W, bodyH, D, 0, 0, 0);

  // Corner pilasters give the tower a strong vertical line
  for (const sx of [-1, 1]) {
    box(concreteParts, 0.22, bodyH, D + 0.1, sx * (W * 0.5 - 0.08), 0, 0);
  }
  // String course every second floor
  for (let f = 1; f < floors; f += 2) {
    box(concreteParts, W + 0.12, 0.12, D + 0.12, 0, shopH + (f - 1) * FH + FH - 0.06, 0);
  }

  // ---- Ground-floor shopfronts ----
  const shops = Math.max(1, Math.round(W / 4.4));
  const shopW = W / shops;
  for (let s = 0; s < shops; s++) {
    const sx = -W * 0.5 + shopW * (s + 0.5);
    const openW = shopW * 0.7;
    const openH = 2.45;
    box(litParts, openW, openH, 0.1, sx, 0.15, D * 0.5 - 0.5);
    box(steelParts, openW + 0.2, 0.16, 0.14, sx, 0.12, D * 0.5 - 0.02);
    box(steelParts, 0.14, openH + 0.3, 0.14, sx - openW * 0.5 - 0.07, 0.12, D * 0.5 - 0.02);
    box(steelParts, 0.14, openH + 0.3, 0.14, sx + openW * 0.5 + 0.07, 0.12, D * 0.5 - 0.02);
    if (rnd() < 0.35) box(concreteParts, openW, openH * 0.4, 0.06, sx, 0.15 + openH * 0.6, D * 0.5 - 0.06);
  }

  // ---- Stacked glazed bay windows on the +Z facade ----
  const bays = irregularBays(W, 2.9, rnd);
  const bayDepth = 0.52 + rnd() * 0.2;
  for (let f = 1; f < floors; f++) {
    const y = shopH + (f - 1) * FH;
    for (const bay of bays) {
      if (rnd() < 0.12) continue;
      const bw = Math.min(1.95, bay.w * (0.56 + rnd() * 0.12));
      const bx = bay.cx + (rnd() - 0.5) * bay.w * 0.1;
      // Sill + head slabs
      box(concreteParts, bw + 0.18, 0.14, bayDepth + 0.12, bx, y + 0.1, D * 0.5 + bayDepth * 0.45);
      box(concreteParts, bw + 0.12, 0.1, bayDepth, bx, y + 1.62, D * 0.5 + bayDepth * 0.42);
      // Side frames
      box(steelParts, 0.08, 1.52, bayDepth, bx - bw * 0.5, y + 0.2, D * 0.5 + bayDepth * 0.45);
      box(steelParts, 0.08, 1.52, bayDepth, bx + bw * 0.5, y + 0.2, D * 0.5 + bayDepth * 0.45);
      // Glazing: front pane plus two side panes
      box(litParts, bw - 0.08, 1.34, 0.06, bx, y + 0.27, D * 0.5 + bayDepth - 0.03);
      box(litParts, 0.06, 1.34, bayDepth * 0.72, bx - bw * 0.5 + 0.04, y + 0.27, D * 0.5 + bayDepth * 0.42);
      box(litParts, 0.06, 1.34, bayDepth * 0.72, bx + bw * 0.5 - 0.04, y + 0.27, D * 0.5 + bayDepth * 0.42);
      // Cap
      box(steelParts, bw + 0.16, 0.06, bayDepth + 0.12, bx, y + 1.72, D * 0.5 + bayDepth * 0.42);
      if (rnd() < 0.28) box(acParts, 0.86, 0.56, 0.44, bx + (rnd() - 0.5) * 0.4, y - 0.5, D * 0.5 + 0.15);
      if (rnd() < 0.18) {
        cageBars(cageParts, bw + 0.04, 1.3, 0.3, bx, y + 0.95, D * 0.5 + bayDepth + 0.16);
      }
    }
    // Side and rear windows keep the oblique faces alive
    for (const side of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        if (rnd() < 0.3) continue;
        const wz = -D * 0.28 + k * D * 0.46;
        box(steelParts, 0.07, 1.32, 1.05, side * (W * 0.5 + 0.02), y + 0.5, wz);
        box(litParts, 0.05, 1.18, 0.9, side * (W * 0.5 + 0.055), y + 0.57, wz);
      }
    }
    for (const bx of [-W * 0.28, W * 0.24]) {
      if (rnd() < 0.25) continue;
      box(steelParts, 1.0, 1.32, 0.07, bx, y + 0.5, -(D * 0.5 + 0.02));
      box(litParts, 0.86, 1.18, 0.05, bx, y + 0.57, -(D * 0.5 + 0.055));
    }
  }

  // ---- Tall vertical neon sign on the facade edge ----
  const vSignMat = pickSign(mats.vsign, rnd);
  if (vSignMat) {
    const vh = Math.min(bodyH - shopH - 1.4, 3.0 + rnd() * 2.4);
    const vx = (rnd() < 0.5 ? -1 : 1) * (W * 0.5 - 0.78);
    const vy = shopH + 0.45 + rnd() * 0.8;
    box(steelParts, 0.88, vh + 0.16, 0.13, vx, vy - 0.08, D * 0.5 + 0.03);
    const vp = new THREE.PlaneGeometry(0.72, vh);
    vp.translate(vx, vy + vh * 0.5, D * 0.5 + 0.12);
    g.add(new THREE.Mesh(vp, vSignMat));
  }

  // ---- Horizontal sign band over the shops ----
  const signMat = pickSign(mats.sign, rnd);
  if (signMat) {
    const sw = W * 0.78;
    const sg = new THREE.PlaneGeometry(sw, sw * 0.2);
    sg.translate(0, shopH - 0.42, D * 0.5 + 0.1);
    g.add(new THREE.Mesh(sg, signMat));
  }

  // ---- Roof: parapet, stair penthouse, rooftop billboard ----
  const roofY = bodyH;
  box(concreteParts, W + 0.28, 0.14, D + 0.28, 0, roofY, 0);
  box(concreteParts, W + 0.28, 0.5, 0.12, 0, roofY + 0.14, D * 0.5 - 0.05);
  box(concreteParts, W + 0.28, 0.5, 0.12, 0, roofY + 0.14, -D * 0.5 + 0.05);
  const px = (rnd() < 0.5 ? -1 : 1) * (W * 0.5 - 1.5);
  box(bodyParts, 2.3, 2.4, 2.0, px, roofY + 0.14, -D * 0.22);
  box(concreteParts, 2.6, 0.14, 2.3, px, roofY + 2.54, -D * 0.22);
  box(litParts, 0.62, 0.62, 0.06, px, roofY + 1.5, -D * 0.22 + 1.03);

  const bbMat = pickSign(mats.sign, rnd);
  if (bbMat && rnd() < 0.78) {
    const bw = Math.min(W * 0.86, 4.6);
    const bh = bw * 0.32;
    const bz = D * 0.14;
    const legH = 1.9 + rnd() * 0.7;
    for (const sx of [-1, -0.34, 0.34, 1]) {
      box(steelParts, 0.075, legH, 0.075, sx * bw * 0.42, roofY + 0.14, bz);
    }
    box(steelParts, bw * 0.9, 0.06, 0.06, 0, roofY + 0.14 + legH * 0.55, bz);
    // Perimeter truss frame (not a solid back plate) so the lit panel still
    // reads as a sign when the camera sees the roof from behind.
    const fy = roofY + 0.14 + legH;
    box(steelParts, bw + 0.12, 0.07, 0.07, 0, fy - 0.04, bz + 0.04);
    box(steelParts, bw + 0.12, 0.07, 0.07, 0, fy + bh - 0.03, bz + 0.04);
    for (const sx of [-1, 1]) {
      box(steelParts, 0.07, bh + 0.1, 0.07, sx * (bw * 0.5 + 0.02), fy - 0.03, bz + 0.04);
    }
    const panel = new THREE.PlaneGeometry(bw, bh);
    panel.translate(0, fy + bh * 0.5, bz + 0.09);
    g.add(new THREE.Mesh(panel, bbMat));
    const backPanel = new THREE.PlaneGeometry(bw, bh);
    backPanel.rotateY(Math.PI);
    backPanel.translate(0, fy + bh * 0.5, bz - 0.01);
    g.add(new THREE.Mesh(backPanel, bbMat));
  }

  g.add(new THREE.Mesh(mergeAll(bodyParts), wallMat));
  g.add(new THREE.Mesh(mergeAll(concreteParts), concreteMat));
  g.add(new THREE.Mesh(mergeAll(steelParts), mats.steel));
  g.add(new THREE.Mesh(mergeAll(litParts), glassMat));
  if (cageParts.length) g.add(new THREE.Mesh(mergeAll(cageParts), mats.cage));
  if (acParts.length) g.add(new THREE.Mesh(mergeAll(acParts), mats.ac));

  decorateRooftop(g, {
    width: W,
    depth: D,
    roofY: bodyH,
    seed: place.seed + 31,
    density: 0.25 + rnd() * 0.35,
    mats: {
      sheet: mats.sheet,
      rust: mats.rust,
      tank: mats.tank,
      wood: mats.wood,
      cloth: mats.laundry,
      steel: mats.steel,
      concrete: concreteMat,
      lit: glassMat,
      planter: mats.planter,
    },
  });

  g.position.set(place.x, place.baseY, place.z);
  g.rotation.y = place.yaw;
  return g;
}
