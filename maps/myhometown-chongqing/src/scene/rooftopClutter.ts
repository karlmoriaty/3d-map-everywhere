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

  const margin = 0.9;
  // Keep props inside the parapet
  const spanX = Math.max(1.2, W - margin * 2);
  const spanZ = Math.max(1.2, D - margin * 2);

  const spot = () => ({
    x: -spanX * 0.5 + rnd() * spanX,
    z: -spanZ * 0.5 + rnd() * spanZ,
  });

  const box = (
    arr: THREE.BufferGeometry[],
    w: number, h: number, d: number,
    x: number, y: number, z: number,
    ry = 0
  ) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(x, y + h * 0.5, z);
    arr.push(g);
  };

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

  if (sheetParts.length) group.add(new THREE.Mesh(mergeAll(sheetParts), mats.sheet));
  if (rustParts.length) group.add(new THREE.Mesh(mergeAll(rustParts), mats.rust));
  if (tankParts.length) group.add(new THREE.Mesh(mergeAll(tankParts), mats.tank));
  if (woodParts.length) group.add(new THREE.Mesh(mergeAll(woodParts), mats.wood));
  if (clothParts.length) group.add(new THREE.Mesh(mergeAll(clothParts), mats.cloth));
  if (steelParts.length) group.add(new THREE.Mesh(mergeAll(steelParts), mats.steel));
}
