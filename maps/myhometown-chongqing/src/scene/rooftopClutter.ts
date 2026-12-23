import * as THREE from 'three';
import { mergeAll } from './facadeKit';
import type { BlockMaterialSet } from './cityBlockTypes';

/**
 * 屋顶加建 — the rooftop clutter that makes a Chongqing skyline real.
 *
 * Old blocks almost never keep a clean roof: somebody welds on a tin shed, adds
 * a second water tank, strings a line for laundry, bolts on a TV aerial, cages a
 * pigeon loft. This irregularity is what breaks the "perfect grid" read — a
 * facade with even storey lines instantly looks like a model, while a roof full
 * of junk looks inhabited.
 *
 * Everything merges per material, so a roof of six props still costs the same
 * handful of draw calls as the block beneath it.
 */

export interface RooftopMaterials {
  sheet: THREE.Material;   // corrugated tin
  rust: THREE.Material;    // rusted frame
  tank: THREE.Material;    // water tank
  wood: THREE.Material;    // scrap timber
  cloth: THREE.Material;   // laundry
  steel: THREE.Material;   // aerial / frame
  concrete: THREE.Material; // penthouse mass
  lit: THREE.Material;      // lit pane inside the penthouse/stair window
  /** Optional illuminated rooftop billboard faces (wide shop-sign materials). */
  billboard?: THREE.Material[];
  /** Optional foliage material for rooftop planter gardens. */
  planter?: THREE.Material;
}

/** Deterministic RNG shared with the block generator. */
function makeRnd(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function decorateRooftop(
  group: THREE.Group,
  opts: {
    width: number;
    depth: number;
    roofY: number;
    seed: number;
    mats: RooftopMaterials;
    /** How much clutter, 0-1. Dense old blocks get 0.9, towers get 0.2. */
    density: number;
  }
): void {
  const { width: W, depth: D, roofY: Y, mats, density } = opts;
  const rnd = makeRnd(opts.seed);

  const sheetParts: THREE.BufferGeometry[] = [];
  const rustParts: THREE.BufferGeometry[] = [];
  const tankParts: THREE.BufferGeometry[] = [];
  const woodParts: THREE.BufferGeometry[] = [];
  const clothParts: THREE.BufferGeometry[] = [];
  const steelParts: THREE.BufferGeometry[] = [];
  const concreteParts: THREE.BufferGeometry[] = [];
  const litParts: THREE.BufferGeometry[] = [];

  const margin = 0.9;
  // Keep props inside the parapet
  const spanX = Math.max(1.2, W - margin * 2);
  const spanZ = Math.max(1.2, D - margin * 2);

  const spot = () => ({
    x: -spanX * 0.5 + rnd() * spanX,
    z: -spanZ * 0.5 + rnd() * spanZ,
  });

  /**
   * Box with UVs scaled to world size.
   *
   * BoxGeometry ships 0-1 UVs per face, so a 2.5 m penthouse and a 0.05 m vent
   * both receive one full copy of the wall texture. On the penthouse that
   * stretches a whole masonry sheet across four metres and the result reads as
   * a flat grey block — which is exactly what the penthouses looked like. This
   * rescales each face by its physical size so brick courses stay brick-sized.
   */
  const box = (
    arr: THREE.BufferGeometry[],
    w: number, h: number, d: number,
    x: number, y: number, z: number,
    ry = 0
  ) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(x, y + h * 0.5, z);

    const uvAttr = g.attributes.uv as THREE.BufferAttribute;
    // BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z (4 verts each)
    for (let i = 0; i < uvAttr.count; i++) {
      const face = Math.floor(i / 4);
      const horiz = face < 2 ? d : w;
      const vert = face === 2 || face === 3 ? d : h;
      uvAttr.setXY(i, uvAttr.getX(i) * horiz, uvAttr.getY(i) * vert);
    }
    uvAttr.needsUpdate = true;
    g.clearGroups();
    arr.push(g);
  };

  // ---- Roof stair penthouse (屋顶楼梯间) ---------------------------------
  // A 0.5 m parapet is sub-pixel from the hero camera. A 3 m penthouse with a
  // door, a window and an overhanging cap is not — it is the single object that
  // makes a flat roof read as a lived-in building at this distance.
  if (rnd() < 0.88) {
    const pw = 2.0 + rnd() * 0.9;
    const pd = 1.8 + rnd() * 0.7;
    const ph = 2.5 + rnd() * 0.7;
    // Tucked to one corner, never dead centre
    const px = (rnd() < 0.5 ? -1 : 1) * (spanX * 0.5 - pw * 0.5 - 0.2);
    const pz = (rnd() < 0.5 ? -1 : 1) * (spanZ * 0.5 - pd * 0.5 - 0.2);

    // Solid mass
    box(concreteParts, pw, ph, pd, px, Y, pz);

    // Lower band: exposed brick on some blocks, tin cladding on others, none on
    // the rest — so no two rooftops share the same penthouse trim.
    const bandStyle = rnd();
    if (bandStyle < 0.42) {
      box(rustParts, pw + 0.04, ph * (0.18 + rnd() * 0.08), pd + 0.04, px, Y + ph * 0.12, pz);
    } else if (bandStyle < 0.64) {
      box(sheetParts, pw + 0.05, ph * 0.3, pd + 0.05, px, Y, pz);
    }

    // Door with a frame and a lintel on the +Z face
    const doorW = pw * 0.32;
    const doorH = ph * 0.56;
    box(rustParts, doorW + 0.14, doorH + 0.1, 0.08, px, Y + 0.1, pz + pd * 0.5 + 0.02);
    box(steelParts, doorW, doorH, 0.1, px, Y + 0.12, pz + pd * 0.5 + 0.05);
    // Lit landing windows on BOTH street-facing faces.
    //
    // The first pass put a single pane on +X only. The block's own random yaw
    // means the hero camera often looks at +Z instead, so the penthouse still
    // showed one grey slab — the detail existed but faced the wrong way. Every
    // penthouse now gets a lit window on +X and one beside the door on +Z, so
    // whichever side faces the city reads as a stair core at night.
    //
    // This pane used to be `steelParts` — a dark solid box, so the penthouse
    // showed one black rectangle and read as a featureless pillar.
    box(rustParts, 0.09, 0.7, pd * 0.46, px + pw * 0.5 + 0.02, Y + ph * 0.58, pz);
    box(litParts, 0.05, 0.5, pd * 0.32, px + pw * 0.5 + 0.07, Y + ph * 0.6, pz);
    box(steelParts, 0.03, 0.5, 0.03, px + pw * 0.5 + 0.095, Y + ph * 0.6, pz);

    // +Z face pane, offset to the side of the door
    const zPaneX = px + pw * 0.24;
    box(rustParts, 0.52, 0.74, 0.09, zPaneX, Y + ph * 0.56, pz + pd * 0.5 + 0.02);
    box(litParts, 0.4, 0.56, 0.05, zPaneX, Y + ph * 0.58, pz + pd * 0.5 + 0.07);
    box(steelParts, 0.03, 0.56, 0.03, zPaneX, Y + ph * 0.58, pz + pd * 0.5 + 0.095);
    // Cross mullion
    box(steelParts, 0.4, 0.03, 0.03, zPaneX, Y + ph * 0.58 + 0.1, pz + pd * 0.5 + 0.095);

    // ---- Door details: threshold step, canopy, and a hand rail ----------
    // A door flush with the wall reads as a dark sticker. Real ones have a
    // step worn into the roof, a little tin canopy, and a rail.
    box(concreteParts, doorW + 0.34, 0.14, 0.34, px, Y, pz + pd * 0.5 + 0.16);
    // Tin canopy over the doorway, tilted
    const canopy = new THREE.BoxGeometry(doorW + 0.42, 0.05, 0.42);
    canopy.rotateX(-0.16);
    canopy.translate(px, Y + doorH + 0.3, pz + pd * 0.5 + 0.2);
    sheetParts.push(canopy);
    // Two thin struts
    for (const sx of [-1, 1]) {
      box(steelParts, 0.035, 0.34, 0.035, px + sx * (doorW * 0.5 + 0.14), Y + doorH + 0.02, pz + pd * 0.5 + 0.34);
    }

    // ---- Roof access ladder on the -Z face ------------------------------
    // The ladder is the one roof element that reads at silhouette distance:
    // two rails and rungs against the sky, 3 m tall.
    if (rnd() < 0.75) {
      const lw = 0.42;
      const lh = ph + 0.55;
      const lz = pz + pd * 0.5 + 0.09;
      for (const sx of [-1, 1]) {
        box(steelParts, 0.045, lh, 0.045, px + sx * lw * 0.5, Y + 0.05, lz);
      }
      const rungs = Math.max(4, Math.floor(lh / 0.32));
      for (let r = 0; r < rungs; r++) {
        box(steelParts, lw + 0.05, 0.035, 0.035, px, Y + 0.24 + r * 0.32, lz);
      }
      // Safety hoop at the top
      box(steelParts, 0.04, 0.5, 0.04, px - lw * 0.5, Y + lh - 0.5, lz - 0.12);
      box(steelParts, 0.04, 0.5, 0.04, px + lw * 0.5, Y + lh - 0.5, lz - 0.12);
      box(steelParts, lw + 0.08, 0.04, 0.04, px, Y + lh - 0.02, lz + 0.12);
    }

    // ---- Water staining down the wall -----------------------------------
    // Vertical dark streaks under the cap lip. Zero geometry cost, and they
    // kill the "clean extruded box" read instantly.
    for (let wsi = 0; wsi < 3; wsi++) {
      const wx = px - pw * 0.5 + (wsi + 0.6 + rnd() * 0.5) * (pw / 3.6);
      const wh = ph * (0.35 + rnd() * 0.4);
      box(rustParts, 0.05 + rnd() * 0.07, wh, 0.015, wx, Y + ph - wh, pz + pd * 0.5 + 0.008);
    }

    // Overhanging cap slab — the classic Chinese rooftop penthouse crown.
    // Some penthouses wear a corrugated tin cap instead, which catches the sun.
    if (rnd() < 0.3) {
      box(sheetParts, pw + 0.42, 0.08, pd + 0.42, px, Y + ph, pz);
    } else {
      box(concreteParts, pw + 0.34, 0.14, pd + 0.34, px, Y + ph, pz);
    }
    // Vent pipe + a little water tank on the cap
    box(rustParts, 0.08, 0.5, 0.08, px + pw * 0.28, Y + ph + 0.14, pz);
    if (rnd() < 0.5) {
      const miniTank = new THREE.CylinderGeometry(0.3, 0.3, 0.5, 8);
      miniTank.translate(px - pw * 0.22, Y + ph + 0.39, pz);
      tankParts.push(miniTank);
    }
  }

  // ---- Tin shed (铁皮房): the single most Chongqing rooftop object ----
  if (rnd() < density * 0.85) {
    const w = 1.8 + rnd() * 2.2;
    const d = 1.4 + rnd() * 1.6;
    const h = 1.3 + rnd() * 0.8;
    const p = spot();
    box(sheetParts, w, h, d, p.x, Y, p.z);

    // Corrugated lean-to roof, slightly oversized and tilted
    const roof = new THREE.BoxGeometry(w + 0.24, 0.07, d + 0.24);
    roof.rotateX(-0.09);
    roof.translate(p.x, Y + h + 0.04, p.z);
    sheetParts.push(roof);

    // Rusted angle iron along the corners
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        box(rustParts, 0.07, h, 0.07, p.x + sx * w * 0.5, Y, p.z + sz * d * 0.5);
      }
    }
    // A small window cut into the shed
    box(rustParts, 0.5, 0.45, 0.05, p.x, Y + h * 0.5, p.z + d * 0.5);
  }

  // ---- Second water tank ----
  if (rnd() < density * 0.7) {
    const p = spot();
    const r = 0.36 + rnd() * 0.16;
    const t = new THREE.CylinderGeometry(r, r, 0.9 + rnd() * 0.4, 10);
    t.translate(p.x, Y + 0.5, p.z);
    tankParts.push(t);
    // Support stand
    for (const sx of [-1, 1]) {
      box(rustParts, 0.06, 0.35, 0.06, p.x + sx * r * 0.6, Y, p.z);
    }
  }

  // ---- Laundry line between two poles ----
  if (rnd() < density * 0.55) {
    const p = spot();
    const len = 2.2 + rnd() * 1.8;
    const ry = rnd() < 0.5 ? 0 : Math.PI * 0.5;
    const dirX = ry === 0 ? len * 0.5 : 0;
    const dirZ = ry === 0 ? 0 : len * 0.5;

    for (const s of [-1, 1]) {
      box(steelParts, 0.05, 1.5, 0.05, p.x + s * dirX, Y, p.z + s * dirZ);
    }
    // The line itself
    box(steelParts, len, 0.02, 0.02, p.x, Y + 1.42, p.z, ry);

    // Things hanging on it
    const n = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5;
      const cx = p.x + (ry === 0 ? t * len : 0);
      const cz = p.z + (ry === 0 ? 0 : t * len);
      const hh = 0.3 + rnd() * 0.3;
      box(clothParts, 0.3, hh, 0.02, cx, Y + 1.42 - hh, cz, ry);
    }
  }

  // ---- Pigeon loft / wire cage ----
  if (rnd() < density * 0.35) {
    const p = spot();
    const w = 0.9 + rnd() * 0.6;
    box(steelParts, w, 0.9, w, p.x, Y, p.z);
    // Slatted roof
    box(rustParts, w + 0.1, 0.06, w + 0.1, p.x, Y + 0.9, p.z);
  }

  // ---- TV aerial: the thin vertical that breaks the skyline ----
  if (rnd() < density * 0.6) {
    const p = spot();
    const h = 1.6 + rnd() * 2.2;
    box(steelParts, 0.045, h, 0.045, p.x, Y, p.z);
    // Cross bars
    for (let i = 0; i < 3; i++) {
      const yy = Y + h * (0.55 + i * 0.15);
      box(steelParts, 0.7 - i * 0.1, 0.02, 0.02, p.x, yy, p.z);
    }
  }

  // ---- Scrap timber pile ----
  if (rnd() < density * 0.4) {
    const p = spot();
    for (let i = 0; i < 3; i++) {
      box(woodParts, 1.1 + rnd() * 0.6, 0.09, 0.22, p.x + (rnd() - 0.5) * 0.4, Y + i * 0.09, p.z + (rnd() - 0.5) * 0.4);
    }
  }

  // ---- Solar panel (newer but ubiquitous) ----
  if (rnd() < density * 0.3) {
    const p = spot();
    const g = new THREE.BoxGeometry(1.5, 0.05, 0.9);
    g.rotateX(-0.42);
    g.translate(p.x, Y + 0.55, p.z);
    steelParts.push(g);
    box(rustParts, 0.06, 0.5, 0.06, p.x - 0.6, Y, p.z);
    box(rustParts, 0.06, 0.5, 0.06, p.x + 0.6, Y, p.z);
  }

  // ---- Rectangular concrete water reservoir room (屋顶水池间) ----
  if (rnd() < density * 0.38 && spanX > 4.5) {
    const rw = 1.8 + rnd() * 0.9;
    const rd = 1.4 + rnd() * 0.6;
    const rh = 1.7 + rnd() * 0.5;
    const rx = (rnd() < 0.5 ? -1 : 1) * (spanX * 0.5 - rw * 0.5 - 0.3);
    const rz = (rnd() - 0.5) * Math.max(0.2, spanZ - rd - 0.6);
    box(concreteParts, rw, rh, rd, rx, Y, rz);
    box(concreteParts, rw + 0.16, 0.1, rd + 0.16, rx, Y + rh, rz);
    // Feed pipe climbing the side
    box(rustParts, 0.07, rh + 0.35, 0.07, rx + rw * 0.5 + 0.06, Y, rz);
  }

  // ---- Rooftop planter garden (屋顶菜园/花园) ----
  if (mats.planter && rnd() < 0.34 && spanX > 3.6) {
    const planterParts: THREE.BufferGeometry[] = [];
    const rows = 2 + Math.floor(rnd() * 2);
    const alongX = rnd() < 0.5;
    const edge = rnd() < 0.5 ? -1 : 1;
    for (let r = 0; r < rows; r++) {
      const len = 1.3 + rnd() * 0.9;
      const px = alongX
        ? (rnd() - 0.5) * Math.max(0.4, spanX - len - 0.4)
        : edge * (spanX * 0.5 - 0.55);
      const pz = alongX
        ? edge * (spanZ * 0.5 - 0.55)
        : (rnd() - 0.5) * Math.max(0.4, spanZ - len - 0.4);
      box(concreteParts, alongX ? len : 0.62, 0.34, alongX ? 0.62 : len, px, Y, pz);
      box(planterParts, alongX ? len * 0.88 : 0.5, 0.36, alongX ? 0.5 : len * 0.88, px, Y + 0.34, pz);
    }
    if (planterParts.length) group.add(new THREE.Mesh(mergeAll(planterParts), mats.planter));
  }

  // ---- Rooftop billboard: steel truss + illuminated panel, visible from the skyline ----
  if (mats.billboard?.length && spanX > 4.6 && rnd() < 0.26 + density * 0.18) {
    const bbMat = mats.billboard[Math.floor(rnd() * mats.billboard.length)];
    const bw = Math.min(spanX - 0.8, 4.6 + rnd() * 2.2);
    const bh = bw * 0.32;
    const px = (rnd() - 0.5) * Math.max(0.2, spanX - bw - 0.5);
    const pz = (rnd() - 0.5) * Math.max(0.2, spanZ - 0.8);
    const legH = 1.7 + rnd() * 0.8;
    // Truss legs + cross bracing
    for (const sx of [-1, -0.33, 0.33, 1]) {
      box(steelParts, 0.075, legH, 0.075, px + sx * (bw * 0.42), Y, pz);
    }
    box(steelParts, bw * 0.9, 0.06, 0.06, px, Y + legH * 0.5, pz);
    box(steelParts, 0.06, 0.06, 0.5, px - bw * 0.42, Y + legH, pz);
    box(steelParts, 0.06, 0.06, 0.5, px + bw * 0.42, Y + legH, pz);
    // Panel always faces +Z — the block's facade side, which faces the diorama —
    // so its text reads correctly from the city camera. The perimeter truss
    // frame sits just behind it, never blocking the glowing face.
    const panel = new THREE.PlaneGeometry(bw, bh);
    panel.translate(px, Y + legH + bh * 0.5, pz + 0.05);
    group.add(new THREE.Mesh(panel, bbMat));
    // Back face: a separate -Z-facing plane with unmirrored UVs, so the sign
    // reads correctly from either side of the block.
    const backPanel = new THREE.PlaneGeometry(bw, bh);
    backPanel.rotateY(Math.PI);
    backPanel.translate(px, Y + legH + bh * 0.5, pz - 0.05);
    group.add(new THREE.Mesh(backPanel, bbMat));
    const fz = pz - 0.03;
    box(steelParts, bw + 0.12, 0.07, 0.07, px, Y + legH - 0.04, fz);
    box(steelParts, bw + 0.12, 0.07, 0.07, px, Y + legH + bh - 0.03, fz);
    for (const sx of [-1, 1]) {
      box(steelParts, 0.07, bh + 0.1, 0.07, px + sx * (bw * 0.5 + 0.02), Y + legH - 0.03, fz);
    }
  }

  if (sheetParts.length) group.add(new THREE.Mesh(mergeAll(sheetParts), mats.sheet));
  if (rustParts.length) group.add(new THREE.Mesh(mergeAll(rustParts), mats.rust));
  if (tankParts.length) group.add(new THREE.Mesh(mergeAll(tankParts), mats.tank));
  if (woodParts.length) group.add(new THREE.Mesh(mergeAll(woodParts), mats.wood));
  if (clothParts.length) group.add(new THREE.Mesh(mergeAll(clothParts), mats.cloth));
  if (steelParts.length) group.add(new THREE.Mesh(mergeAll(steelParts), mats.steel));
  if (concreteParts.length) group.add(new THREE.Mesh(mergeAll(concreteParts), mats.concrete));
  if (litParts.length) group.add(new THREE.Mesh(mergeAll(litParts), mats.lit));
}
