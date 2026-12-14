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
  sign: THREE.Material[];
  roof: THREE.Material;
  tank: THREE.Material;
  cloth: THREE.Material[];
  /** Rooftop clutter: corrugated sheet, rust, laundry */
  sheet: THREE.Material;
  rust: THREE.Material;
  laundry: THREE.Material;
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
  const units = Math.max(2, Math.round(L / 3.3));
  const unitW = L / units;
  for (let f = 0; f < floors; f++) {
    const y = f * FH;
    for (let u = 0; u < units; u++) {
      const ux = -L * 0.5 + unitW * (u + 0.5);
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
      const winW = Math.min(1.5, unitW * 0.42);
      box(steelParts, winW + 0.12, 1.42, 0.07, ux + unitW * 0.18, y + FH * 0.42, wallZ + 0.01);
      box(litParts, winW, 1.3, 0.05, ux + unitW * 0.18, y + FH * 0.42 + 0.06, wallZ + 0.075);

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
        box(cageParts, winW + 0.16, 1.46, 0.4, ux + unitW * 0.18, y + FH * 0.42, D * 0.5 - corridor * 0.5 + 0.22);
      }

      // AC hung under the slab
      if (rnd() < 0.34 && f > 0) {
        box(acParts, 0.92, 0.62, 0.5, ux + unitW * 0.3, y - 0.55, D * 0.5 - corridor * 0.5 + 0.2);
      }
    }
  }

  // ---- Stair core punched through one end ----
  const coreW = 2.5;
  const coreD = 3.0;
  const coreX = L * 0.5 - coreW * 0.5;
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
  for (const tx of [-L * 0.28, L * 0.12]) {
    const t = new THREE.CylinderGeometry(0.52, 0.52, 1.2, 12);
    t.translate(tx, roofY + 0.74, -corridor * 0.5 - D * 0.18);
    concreteParts.push(t);
  }

  // ---- Assemble ----------------------------------------------------------
  g.add(new THREE.Mesh(mergeAll(bodyParts), mats.wall));
  g.add(new THREE.Mesh(mergeAll(concreteParts), mats.concrete));
  g.add(new THREE.Mesh(mergeAll(steelParts), mats.steel));
  // Glass panes were missing entirely from this archetype — assemble them or
  // the corridor blocks stay dark while every neighbouring block is lit.
  if (litParts.length) g.add(new THREE.Mesh(mergeAll(litParts), mats.glass[0]));
  if (cageParts.length) g.add(new THREE.Mesh(mergeAll(cageParts), mats.cage));
  if (acParts.length) g.add(new THREE.Mesh(mergeAll(acParts), mats.ac));


  // Rooftop clutter — what actually makes a skyline look inhabited
  decorateRooftop(g, {
    width: L,
    depth: D,
    roofY: bodyH,
    seed: place.seed + 17,
    density: 0.85,
    mats: {
      sheet: mats.sheet,
      rust: mats.rust,
      tank: mats.tank,
      wood: mats.wood,
      cloth: mats.laundry,
      steel: mats.steel,
      concrete: mats.concrete,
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
  const units = Math.max(2, Math.round(W / 3.6));
  const unitW = W / units;
  for (let f = 1; f < floors; f++) {
    const y = shopH + (f - 1) * FH;
    for (let u = 0; u < units; u++) {
      const ux = -W * 0.5 + unitW * (u + 0.5);

      // Window
      const winW = Math.min(1.6, unitW * 0.46);
      box(steelParts, winW + 0.14, 1.5, 0.08, ux, y + FH * 0.4, D * 0.5 + 0.02);
      box(litParts, winW, 1.34, 0.06, ux, y + FH * 0.4 + 0.08, D * 0.5 + 0.05);

      // Enclosed balcony every other storey
      if (f % 2 === 1) {
        box(concreteParts, unitW * 0.8, 0.14, 0.9, ux, y + 0.1, D * 0.5 + 0.45);
        box(litParts, unitW * 0.76, 1.15, 0.06, ux, y + 0.24, D * 0.5 + 0.86);
        box(steelParts, unitW * 0.8, 0.08, 0.08, ux, y + 1.42, D * 0.5 + 0.86);
      }

      if (rnd() < 0.55) {
        box(cageParts, winW + 0.2, 1.56, 0.42, ux, y + FH * 0.4, D * 0.5 + 0.24);
      }
      if (rnd() < 0.38) {
        box(acParts, 0.9, 0.6, 0.48, ux + unitW * 0.34, y + 0.6, D * 0.5 + 0.2);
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

  g.add(new THREE.Mesh(mergeAll(bodyParts), mats.wall));
  g.add(new THREE.Mesh(mergeAll(concreteParts), mats.concrete));
  g.add(new THREE.Mesh(mergeAll(steelParts), mats.steel));
  g.add(new THREE.Mesh(mergeAll(litParts), mats.glass[0]));
  if (cageParts.length) g.add(new THREE.Mesh(mergeAll(cageParts), mats.cage));
  if (acParts.length) g.add(new THREE.Mesh(mergeAll(acParts), mats.ac));

  // ---- Illuminated sign band above the shopfronts ----
  const signMat = mats.sign[Math.floor(rnd() * mats.sign.length)];
  const signW = W * 0.82;
  const signGeo = new THREE.PlaneGeometry(signW, signW * 0.16);
  signGeo.translate(0, shopH - 0.45, D * 0.5 + 0.1);
  g.add(new THREE.Mesh(signGeo, signMat));

  // ---- Awning over one shop ----
  const awningGeo = new THREE.BoxGeometry(shopW * 0.8, 0.06, 1.5);
  awningGeo.rotateX(-0.3);
  awningGeo.translate(-W * 0.25, shopH - 0.95, D * 0.5 + 0.7);
  g.add(new THREE.Mesh(awningGeo, mats.ac));


  decorateRooftop(g, {
    width: W,
    depth: D,
    roofY: bodyH,
    seed: place.seed + 23,
    density: 0.5,
    mats: {
      sheet: mats.sheet,
      rust: mats.rust,
      tank: mats.tank,
      wood: mats.wood,
      cloth: mats.laundry,
      steel: mats.steel,
      concrete: mats.concrete,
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

  // Projecting stair core, centre of the facade
  const coreW = 2.4;
  const coreD = 1.5;
  box(bodyParts, coreW, bodyH + 1.6, coreD, 0, 0, D * 0.5 + coreD * 0.5 - 0.1);
  for (let f = 0; f < floors; f++) {
    // Stair window: a vertical slot per landing
    box(steelParts, coreW * 0.5, 1.2, 0.06, 0, f * FH + 0.9, D * 0.5 + coreD - 0.06);
  }

  // Two flats per storey, flanking the core
  for (let f = 0; f < floors; f++) {
    const y = f * FH;
    for (const side of [-1, 1]) {
      const fx = side * (coreW * 0.5 + (W * 0.5 - coreW * 0.5) * 0.5);

      // Enclosed balcony (glazed), the signature of a lived-in walk-up
      const bw = Math.min(2.6, (W - coreW) * 0.42);
      box(concreteParts, bw, 0.14, 0.95, fx, y + 0.1, D * 0.5 + 0.42);
      box(litParts, bw * 0.94, 1.25, 0.06, fx, y + 0.24, D * 0.5 + 0.82);
      box(steelParts, bw, 0.06, 0.06, fx, y + 1.48, D * 0.5 + 0.82);
      // Side cheeks
      box(concreteParts, 0.08, 1.4, 0.95, fx - bw * 0.5, y + 0.1, D * 0.5 + 0.42);
      box(concreteParts, 0.08, 1.4, 0.95, fx + bw * 0.5, y + 0.1, D * 0.5 + 0.42);

      // Rear/side windows
      const winW = Math.min(1.5, bw * 0.8);
      box(steelParts, winW + 0.14, 1.4, 0.08, fx, y + FH * 0.55, D * 0.5 + 0.02);
      box(litParts, winW, 1.26, 0.06, fx, y + FH * 0.55 + 0.07, D * 0.5 + 0.05);

      if (rnd() < 0.6) {
        box(cageParts, winW + 0.18, 1.46, 0.4, fx, y + FH * 0.55, D * 0.5 + 0.22);
      }
      if (rnd() < 0.45) {
        box(acParts, 0.88, 0.58, 0.46, fx + side * bw * 0.62, y + 0.5, D * 0.5 + 0.18);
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

  g.add(new THREE.Mesh(mergeAll(bodyParts), mats.wall));
  g.add(new THREE.Mesh(mergeAll(concreteParts), mats.concrete));
  g.add(new THREE.Mesh(mergeAll(steelParts), mats.steel));
  g.add(new THREE.Mesh(mergeAll(litParts), mats.glass[0]));
  if (cageParts.length) g.add(new THREE.Mesh(mergeAll(cageParts), mats.cage));
  if (acParts.length) g.add(new THREE.Mesh(mergeAll(acParts), mats.ac));


  decorateRooftop(g, {
    width: W,
    depth: D,
    roofY: bodyH,
    seed: place.seed + 23,
    density: 0.5,
    mats: {
      sheet: mats.sheet,
      rust: mats.rust,
      tank: mats.tank,
      wood: mats.wood,
      cloth: mats.laundry,
      steel: mats.steel,
      concrete: mats.concrete,
    },
  });

  g.position.set(place.x, place.baseY, place.z);
  g.rotation.y = place.yaw;
  return g;
}
