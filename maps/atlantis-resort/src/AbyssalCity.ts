import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Euler,
  Group, IcosahedronGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, Points,
  ShaderMaterial, TorusGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Mat = MeshStandardMaterial | MeshBasicMaterial;

class Batch {
  groups = new Map<Mat, BufferGeometry[]>();
  push(mat: Mat, g: BufferGeometry) {
    if (g.index) { const flat = g.toNonIndexed(); g.dispose(); g = flat; }
    let list = this.groups.get(mat);
    if (!list) { list = []; this.groups.set(mat, list); }
    list.push(g);
  }
  box(mat: Mat, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0, rx = 0, rz = 0) {
    const g = new BoxGeometry(w, h, d);
    if (rx || ry || rz) g.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(rx, ry, rz, 'YXZ')));
    g.translate(x, y, z);
    this.push(mat, g);
  }
  cyl(mat: Mat, x: number, y: number, z: number, rt: number, rb: number, h: number, seg = 6, ry = 0, rx = 0, rz = 0) {
    const g = new CylinderGeometry(rt, rb, h, seg);
    if (rx || ry || rz) g.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(rx, ry, rz, 'YXZ')));
    g.translate(x, y, z);
    this.push(mat, g);
  }
  cone(mat: Mat, x: number, y: number, z: number, r: number, h: number, seg = 6, ry = 0, rx = 0, rz = 0) {
    const g = new ConeGeometry(r, h, seg);
    if (rx || ry || rz) g.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(rx, ry, rz, 'YXZ')));
    g.translate(x, y, z);
    this.push(mat, g);
  }
  octa(mat: Mat, x: number, y: number, z: number, sx: number, sy: number, sz: number, ry = 0) {
    const g = new OctahedronGeometry(1, 0);
    g.scale(sx, sy, sz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    this.push(mat, g);
  }
  torus(mat: Mat, x: number, y: number, z: number, R: number, tube: number, radial = 8, tubular = 48, ry = 0, rx = 0) {
    const g = new TorusGeometry(R, tube, radial, tubular);
    if (rx || ry) g.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(rx, ry, 0, 'YXZ')));
    g.translate(x, y, z);
    this.push(mat, g);
  }
  finish(parent: Group, lookups: Map<Mat, { cast?: boolean; source?: [string, number] }>) {
    for (const [mat, geos] of this.groups) {
      if (!geos.length) continue;
      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!merged) continue;
      const mesh = new Mesh(merged, mat);
      const info = lookups.get(mat);
      mesh.name = `ABYSSAL_CITY_${mat.name}`;
      mesh.castShadow = !!info?.cast;
      mesh.receiveShadow = true;
      parent.add(mesh);
      if (info?.source) yields.push({ mesh, color: info.source[0], strength: info.source[1] });
    }
    this.groups.clear();
  }
}
const yields: { mesh: Mesh; color: string; strength: number }[] = [];

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildAbyssalCity(scene: any, time: { value: number }, bloom: any, environment: any) {
  const root = new Group();
  root.name = 'ABYSSAL_GOTHAM_ATLANTIS';
  scene.add(root);
  yields.length = 0;

  const basalt = new MeshStandardMaterial({ name: 'Abyssal basalt', color: '#080d11', roughness: 0.82, metalness: 0.3 });
  const obsidian = new MeshStandardMaterial({ name: 'Black obsidian', color: '#0e181d', roughness: 0.46, metalness: 0.62 });
  const verdigris = new MeshStandardMaterial({ name: 'Verdigris bronze', color: '#12302f', roughness: 0.56, metalness: 0.55 });
  const bronzeDark = new MeshStandardMaterial({ name: 'Buried bronze', color: '#2a241b', roughness: 0.5, metalness: 0.72 });
  const glowCyan = new MeshBasicMaterial({ name: 'Rune cyan', color: '#77f2ff', fog: false, toneMapped: false });
  const glowDim = new MeshBasicMaterial({ name: 'Cold slit', color: '#22606c', fog: false });
  const glowAmber = new MeshBasicMaterial({ name: 'Old amber', color: '#c9803a', fog: false });
  for (const m of [basalt, obsidian, verdigris, bronzeDark]) {
    m.envMap = environment;
    m.envMapIntensity = 0.55;
  }

  const batch = new Batch();
  const lookups = new Map<Mat, { cast?: boolean; source?: [string, number] }>([
    [basalt, { cast: true }],
    [obsidian, { cast: true }],
    [verdigris, { cast: true }],
    [bronzeDark, { cast: true }],
    [glowCyan, { source: ['#5fe6f5', 0.55] }],
    [glowDim, {}],
    [glowAmber, {}],
  ]);

  const R = rng(88231);

  // ---- Towers -------------------------------------------------------------
  const towerPlate = (x: number, z: number, ry: number) => {
    const c = Math.cos(ry), s = Math.sin(ry);
    return {
      p: (lx: number, lz: number) => [x + lx * c + lz * s, z - lx * s + lz * c],
      ry,
    };
  };
  const addWindowStrip = (pt: { p: (x: number, z: number) => [number, number]; ry: number }, mat: Mat, lx: number, ly: number, lz: number, w: number, h: number, depth = 0.22) => {
    const [wx, wz] = pt.p(lx, lz);
    batch.box(mat, wx, ly, wz, w, h, depth, pt.ry);
  };

  function spireTower(x: number, z: number, h: number, w: number, ry: number) {
    const pt = towerPlate(x, z, ry);
    const B = (m: Mat, lx: number, ly: number, lz: number, sw: number, sh: number, sd: number) => {
      const [wx, wz] = pt.p(lx, lz);
      batch.box(m, wx, ly, wz, sw, sh, sd, ry);
    };
    const yBase = -22;
    const h1 = h * 0.44, h2 = h * 0.24, h3 = h * 0.14;
    B(basalt, 0, (h1 + yBase) / 2, 0, w, h1 - yBase, w);
    B(obsidian, 0, (h1 + 0.35 + yBase) / 2, 0, w * 0.985, h1 - yBase - 0.7, w * 0.985);
    B(basalt, 0, h1 + h2 / 2, 0, w * 0.76, h2, w * 0.76);
    B(obsidian, 0, h1 + h2 / 2, 0, w * 0.72, h2 - 0.6, w * 0.72);
    B(basalt, 0, h1 + h2 + h3 / 2, 0, w * 0.52, h3, w * 0.52);
    // corner piers, ribs
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B(obsidian, sx * w * 0.47, (h1 * 0.85 + yBase) / 2, sz * w * 0.47, w * 0.13, h1 * 0.85 - yBase, w * 0.13);
      const [px, pz] = pt.p(sx * w * 0.23, sz * w * 0.23);
      batch.box(obsidian, px, h1 + h2 + h3 * 0.62, pz, w * 0.1, h3 * 1.24, w * 0.1, ry);
      batch.cone(obsidian, px, h1 + h2 + h3 * 1.24 + w * 0.22, pz, w * 0.07, w * 0.6, 6);
    }
    for (const side of [-1, 1]) {
      for (const rib of [-0.3, 0, 0.3]) {
        if (rib === 0) continue;
        const [rx, rz] = pt.p(rib * w, 0);
        batch.box(bronzeDark, rx, (h1 + yBase) / 2 + 1, rz + 0, w * 0.06, h1 - yBase - 6, w * 0.94, ry);
        const [rx2, rz2] = pt.p(0, side * w * 0.5);
        void rx2; void rz2;
      }
    }
    // horizontal rune belt + tiers seams
    for (const [yb, span] of [[h1 * 0.52, w], [h1 * 0.97, w * 0.8], [h1 + h2 * 0.98, w * 0.58]] as [number, number][]) {
      const [bx, bz] = pt.p(0, 0);
      batch.box(glowCyan, bx, yb, bz, span, 0.5, span * 0.28, ry);
      batch.box(glowCyan, bx, yb, bz, span * 0.28, 0.5, span, ry);
    }
    // slit windows on four sides
    const rows = Math.max(6, Math.round(h / 9));
    for (const side of [-1, 1]) {
      for (let r = 0; r < rows; r++) {
        const y = -4 + r * (h1 * 0.86 + 4) / rows;
        for (let col = 0; col < 3; col++) {
          const u = (col - 1) * w * 0.25;
          const q = R();
          if (q > 0.62) continue;
          const m = q < 0.13 ? glowCyan : q < 0.46 ? glowDim : obsidian;
          const [wx, wz] = side < 0 ? pt.p(u, w * 0.502) : pt.p(u, -w * 0.502);
          batch.box(m, wx, y, wz, 0.36, h1 / rows * 0.42, 0.14, ry);
          const [wx2, wz2] = side < 0 ? pt.p(w * 0.502, u) : pt.p(-w * 0.502, u);
          batch.box(m, wx2, y, wz2, 0.14, h1 / rows * 0.42, 0.36, ry);
        }
      }
    }
    // crown: spire + needle
    const [cx, cz] = pt.p(0, 0);
    batch.cone(obsidian, cx, h1 + h2 + h3 + h * 0.15, cz, w * 0.3, h * 0.3, 8);
    batch.cyl(bronzeDark, cx, h1 + h2 + h3 + h * 0.33, cz, w * 0.03, w * 0.055, h * 0.2, 6);
    batch.cone(glowCyan, cx, h1 + h2 + h3 + h * 0.415, cz, w * 0.05, h * 0.05, 6);
  }

  // Clean ziggurat generator (absolute heights)
  function stepTower(x: number, z: number, h: number, w: number, ry: number) {
    const pt = towerPlate(x, z, ry);
    const B = (m: Mat, lx: number, ly: number, lz: number, sw: number, sh: number, sd: number) => {
      const [wx, wz] = pt.p(lx, lz);
      batch.box(m, wx, ly, wz, sw, sh, sd, ry);
    };
    const yBase = -22;
    let base = 0;
    const tiers = [
      [1.0, 0.42, basalt], [0.79, 0.24, obsidian], [0.59, 0.18, basalt], [0.4, 0.12, obsidian],
    ] as [number, number, Mat][];
    for (const [sc, frac, mat] of tiers) {
      const top = base + h * frac;
      B(mat, 0, (base + top) / 2, 0, w * sc, top - base, w * sc);
      base = top;
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B(obsidian, sx * w * 0.47, (h * 0.36 + yBase) / 2, sz * w * 0.47, w * 0.12, h * 0.36 - yBase, w * 0.12);
    }
    // huge front rune column
    for (const side of [-1, 1]) {
      const [fx, fz] = pt.p(0, side * (w * 0.5 + 0.05));
      batch.box(glowCyan, fx, h * 0.24, fz, 0.55, h * 0.46, 0.16, ry);
      for (let k = 0; k < 7; k++) {
        const yy = h * 0.05 + k * h * 0.058;
        batch.box(glowCyan, fx, yy, fz, 2.2, 0.34, 0.2, ry);
      }
      const [fx2, fz2] = pt.p(side < 0 ? w * 0.5 : -w * 0.5, 0);
      // side seam
      batch.box(glowDim, pt.p(0, 0)[0], h * 0.42, pt.p(0, 0)[1], w * 1.44, 0.34, w * 0.16, ry);
      void fx2; void fz2;
    }
    // antenna mast
    const [cx, cz] = pt.p(0, 0);
    batch.cyl(bronzeDark, cx, base + h * 0.12, cz, w * 0.035, w * 0.09, h * 0.24, 6);
    batch.torus(glowCyan, cx, base + h * 0.115, cz, w * 0.17, 0.24, 6, 24, ry, Math.PI / 2);
    batch.cone(glowCyan, cx, base + h * 0.26, cz, w * 0.055, h * 0.06, 6);
    // horizontal dark bands
    for (const f of [0.42, 0.66, 0.84]) {
      B(bronzeDark, 0, h * f, 0, w * (f < 0.5 ? 1.02 : f < 0.7 ? 0.81 : 0.61), 0.6, w * (f < 0.5 ? 1.02 : f < 0.7 ? 0.81 : 0.61));
    }
    // window slits on each tier
    for (let ti = 0; ti < tiers.length; ti++) {
      const [sc, frac] = tiers[ti];
      const top = tiers.slice(0, ti + 1).reduce((a, t) => a + t[1], 0) * h;
      const bottom = top - frac * h;
      const rows = Math.max(2, Math.round(frac * h / 10));
      for (const side of [-1, 1]) for (const axis of [0, 1]) for (let r = 0; r < rows; r++) for (let c = -1; c <= 1; c++) {
        if (R() > 0.36) continue;
        const yy = bottom + (r + 0.5) * (top - bottom) / rows;
        const u = c * w * sc * 0.24;
        const d = w * sc * 0.5 + 0.05;
        const m = R() < 0.22 ? glowCyan : glowDim;
        const [wx, wz] = axis === 0 ? pt.p(u, side * d) : pt.p(side * d, u);
        batch.box(m, wx, yy, wz, axis === 0 ? 0.32 : 0.14, (top - bottom) / rows * 0.44, axis === 0 ? 0.14 : 0.32, ry);
      }
    }
    void yBase;
  }

  function twinTower(x: number, z: number, h: number, w: number, ry: number) {
    const pt = towerPlate(x, z, ry);
    const B = (m: Mat, lx: number, ly: number, lz: number, sw: number, sh: number, sd: number) => {
      const [wx, wz] = pt.p(lx, lz);
      batch.box(m, wx, ly, wz, sw, sh, sd, ry);
    };
    B(basalt, 0, 5, 0, w, 46, w * 0.8); // podium (from -18 up to 28)
    B(obsidian, 0, 14, 0, w * 0.92, 34, w * 0.72);
    const sh = w * 0.34;
    for (const sx of [-1, 1]) {
      B(basalt, sx * w * 0.28, (h * 0.5 - 12), 0, sh, h + 24, sh);
      B(obsidian, sx * w * 0.28, h * 0.5, 0, sh * 0.86, h * 0.94, sh * 0.86);
      const [px, pz] = pt.p(sx * w * 0.28, 0);
      batch.cone(obsidian, px, h + h * 0.16, pz, sh * 0.62, h * 0.3, 6, ry);
      batch.cyl(glowCyan, px, h + h * 0.31, pz, 0.12, 0.3, h * 0.09, 5);
      for (const ly of [0.3, 0.52, 0.74]) {
        const yy = h * ly;
        B(glowCyan, sx * w * 0.28, yy, 0, sh * 0.9, 0.42, sh * 0.9);
      }
      for (let r = 0; r < Math.round(h / 10); r++) {
        if (R() > 0.34) continue;
        const yy = 6 + r * h * 0.82 / Math.round(h / 10);
        const m = R() < 0.2 ? glowCyan : glowDim;
        for (const s2 of [-1, 1]) {
          const [wx, wz] = pt.p(sx * w * 0.28, s2 * sh * 0.5);
          batch.box(m, wx, yy, wz, 0.3, 1.8, 0.15, ry);
        }
      }
    }
    // connecting sky bridges & rune ring
    for (const ly of [h * 0.4, h * 0.68]) {
      B(bronzeDark, 0, ly, 0, w * 0.34, h * 0.05, sh * 0.5);
      B(glowCyan, 0, ly - h * 0.027, 0, w * 0.32, 0.28, sh * 0.34);
    }
    const [cx, cz] = pt.p(0, 0);
    batch.torus(glowCyan, cx, h * 0.86, cz, w * 0.3, 0.42, 6, 32, ry, Math.PI / 2);
    batch.cone(bronzeDark, cx, h * 1.02, cz, w * 0.08, h * 0.12, 6);
  }

  function obeliskTower(x: number, z: number, h: number, w: number, ry: number) {
    const pt = towerPlate(x, z, ry);
    const B = (m: Mat, lx: number, ly: number, lz: number, sw: number, sh: number, sd: number) => {
      const [wx, wz] = pt.p(lx, lz);
      batch.box(m, wx, ly, wz, sw, sh, sd, ry);
    };
    const [cx, cz] = pt.p(0, 0);
    batch.cyl(basalt, cx, (h + 18) / 2 - 12, cz, w * 0.34, w * 0.72, h + 18, 4, ry + Math.PI / 4);
    batch.cyl(obsidian, cx, (h * 0.9 + 8) / 2, cz, w * 0.27, w * 0.62, h * 0.9 - 8, 4, ry + Math.PI / 4);
    // corner fin rods
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const [fx, fz] = pt.p(sx * w * 0.36, sz * w * 0.36);
      batch.box(obsidian, fx, h * 0.48, fz, w * 0.1, h * 0.96, w * 0.1, ry);
      batch.cone(obsidian, fx, h * 1.0, fz, w * 0.06, h * 0.09, 5);
    }
    // flared crown with halo rings
    batch.cyl(verdigris, cx, h * 0.98, cz, w * 0.56, w * 0.36, h * 0.06, 8);
    batch.cone(bronzeDark, cx, h * 1.08, cz, w * 0.2, h * 0.16, 6);
    batch.cyl(glowCyan, cx, h * 1.175, cz, 0.1, w * 0.07, h * 0.07, 5);
    for (const ly of [0.36, 0.66]) {
      batch.torus(glowCyan, cx, h * ly, cz, w * (0.66 - ly * 0.42), 0.32, 6, 28, ry, Math.PI / 2);
      batch.torus(obsidian, cx, h * ly - 1.2, cz, w * (0.70 - ly * 0.42), 0.5, 6, 28, ry, Math.PI / 2);
    }
    // glowing vertical shafts on four faces
    for (const side of [-1, 1]) for (const axis of [0, 1]) {
      for (const off of [-0.16, 0.16]) {
        const lx = axis === 0 ? off * w : side * (w * (0.34 - 0.05));
        const lz = axis === 0 ? side * (w * (0.34 - 0.05)) : off * w;
        const [wx, wz] = pt.p(lx, lz);
        batch.box(R() < 0.3 ? glowCyan : glowDim, wx, h * 0.3, wz, 0.2, h * 0.38, 0.14, ry);
      }
    }
  }

  // Placement rings around the old citadel (center ~8, 0)
  const C = { x: 8, z: 0 };
  const camAngle = Math.atan2(172, -104); // overview camera direction from citadel center
  const bgAngle = Math.atan2(-90, 52.8 - 8);
  const towers: { x: number; z: number; h: number; w: number; style: number; ry: number }[] = [];
  const tryPlace = (radius: number, angle: number, h: number, w: number, style: number) => {
    const x = C.x + Math.cos(angle) * radius;
    const z = C.z + Math.sin(angle) * radius;
    towers.push({ x, z, h, w, style, ry: angle + Math.PI * 0.5 + (R() - 0.5) * 0.3 });
  };
  // inner ring: 9 towers, skip camera side & backdrop corridor
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.28;
    const dCam = Math.abs(Math.atan2(Math.sin(a - camAngle), Math.cos(a - camAngle)));
    const dBg = Math.abs(Math.atan2(Math.sin(a - bgAngle), Math.cos(a - bgAngle)));
    if (dCam < 0.45 || dBg < 0.36) continue;
    tryPlace(51 + R() * 10, a, 46 + R() * 34, 8.5 + R() * 4.5, i % 4 === 2 ? 1 : i % 4 === 3 ? 2 : 0);
  }
  // mid ring
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 - 0.12;
    const dBg = Math.abs(Math.atan2(Math.sin(a - bgAngle), Math.cos(a - bgAngle)));
    const dCam = Math.abs(Math.atan2(Math.sin(a - camAngle), Math.cos(a - camAngle)));
    if (dBg < 0.3 || dCam < 0.44) continue;
    tryPlace(84 + R() * 22, a, 68 + R() * 46, 10 + R() * 6, i % 4 === 0 ? 1 : i % 4 === 1 ? 0 : i % 4 === 2 ? 2 : 3);
  }
  // far ring
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2 + 0.1;
    const dBg = Math.abs(Math.atan2(Math.sin(a - bgAngle), Math.cos(a - bgAngle)));
    const dCam = Math.abs(Math.atan2(Math.sin(a - camAngle), Math.cos(a - camAngle)));
    if (dBg < 0.24 || dCam < 0.40) continue;
    tryPlace(124 + R() * 34, a, 88 + R() * 62, 12 + R() * 8, i % 3 === 0 ? 1 : i % 3 === 1 ? 0 : 3);
  }
  for (const t of towers) {
    if (t.style === 0) spireTower(t.x, t.z, t.h, t.w, t.ry);
    else if (t.style === 1) stepTower(t.x, t.z, t.h, t.w, t.ry);
    else if (t.style === 2) twinTower(t.x, t.z, t.h, t.w, t.ry);
    else obeliskTower(t.x, t.z, t.h, t.w, t.ry);
  }

  // ---- Rune obelisks ------------------------------------------------------
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.16;
    const r = 40 + (i % 2) * 6;
    const ox = C.x + Math.cos(a) * r, oz = C.z + Math.sin(a) * r;
    const oh = 15 + (i % 4) * 3.2;
    const ow = 2.2 + (i % 3) * 0.35;
    const ry = a + Math.PI / 2;
    const c = Math.cos(ry), s = Math.sin(ry);
    const P = (lx: number, lz: number) => [ox + lx * c + lz * s, oz - lx * s + lz * c] as [number, number];
    const [cx, cz] = P(0, 0);
    batch.box(basalt, cx, oh / 2 - 6, cz, ow * 1.45, oh + 12, ow * 1.45, ry);
    batch.box(obsidian, cx, oh / 2 + 2.2, cz, ow * 1.12, oh - 4.4, ow * 1.12, ry);
    batch.cone(bronzeDark, cx, oh + 1.6, cz, ow * 0.56, 3.2, 4, ry + Math.PI / 4);
    batch.cone(glowCyan, cx, oh + 3.6, cz, 0.3, 1.4, 4);
    for (const side of [-1, 1]) {
      const l=side*(ow*0.58+0.03);
      for (let k=0;k<5;k++){const [gx,gz]=P(0, l); batch.box(glowCyan, gx, 3.2 + k*2.6, gz, 0.42, 1.1, 0.12, ry);}
      const [gx2,gz2]=P(l, 0); for(let k=0;k<4;k++) batch.box(glowDim, gx2, 4.1 + k*2.8, gz2, 0.12, 0.9, 0.4, ry);
    }
  }

  // ---- Colossal halo & trident colossus (backdrop) ------------------------
  const tx = 52.8, tz = -90;
  const tridentRy = Math.atan2(-34 - tx, 84.4 - tz);
  const ct = Math.cos(tridentRy), st = Math.sin(tridentRy);
  const TP = (lx: number, lz: number) => [tx + lx * ct + lz * st, tz - lx * st + lz * ct] as [number, number];
  {
    const P = (lx: number, lz: number) => TP(lx, lz);
    const B = (m: Mat, lx: number, ly: number, lz: number, sw: number, sh: number, sd: number) => {
      const [wx, wz] = P(lx, lz);
      batch.box(m, wx, ly, wz, sw, sh, sd, tridentRy);
    };
    const [px, pz] = P(0, 0);
    // stepped plinth
    B(basalt, 0, 2, 0, 46, 14, 22); B(obsidian, 0, 12, 0, 34, 10, 16);
    B(glowCyan, 0, 17.4, -8.1, 30, 0.5, 0.3); B(glowCyan, 0, 17.4, 8.1, 30, 0.5, 0.3);
    // shaft
    batch.cyl(bronzeDark, px, 54, pz, 1.7, 3.2, 76, 8);
    batch.cyl(obsidian, px, 54, pz, 2.1, 3.6, 8, 8);
    for (const y of [26, 44, 62, 78]) {
      batch.torus(glowCyan, px, y, pz, 3.5, 0.34, 6, 20, tridentRy, Math.PI / 2);
      batch.torus(bronzeDark, px, y - 0.9, pz, 4.0, 0.42, 6, 20, tridentRy, Math.PI / 2);
    }
    // horizontal glowing rune seam up the shaft (front)
    for (let k = 0; k < 9; k++) B(glowCyan, 0, 24 + k * 6.6, 3.42, 0.5, 2.4, 0.2);
    // crossguard
    B(bronzeDark, 0, 88, 0, 34, 3.4, 3.8);
    B(glowCyan, 0, 88.1, 2.12, 28, 0.6, 0.24);
    for (const sx of [-1, 1]) {
      const [hx, hz] = P(sx * 16, 0);
      batch.cyl(bronzeDark, hx, 88, hz, 1.5, 2.3, 6, 6, tridentRy, Math.PI / 2);
      // side prongs rising
      const seg = [[sx * 7.5, 90, sx * 12.5, 100], [sx * 12.5, 100, sx * 13.5, 114], [sx * 13.5, 114, sx * 13.1, 126]] as [number, number, number, number][];
      for (const [ax, ay, bx, by] of seg) {
        const [wx, wz] = P((ax + bx) / 2, 0);
        const len = Math.hypot(by - ay, bx - ax);
        const tilt = Math.atan2(bx - ax, by - ay);
        batch.box(bronzeDark, wx, (ay + by) / 2, wz, 1.8, len, 1.8, tridentRy, 0, tilt);
        B(glowCyan, (ax + bx) / 2, (ay + by) / 2, 1.06, 0.34, len * 0.82, 0.2);
      }
      const [lx, lz] = P(sx * 13.1, 0);
      batch.octa(obsidian, lx, 130, lz, 2.6, 6.4, 1.5, tridentRy);
      batch.cone(glowCyan, lx, 137, lz, 0.34, 2.2, 5);
    }
    // central prong
    B(bronzeDark, 0, 104, 0, 4.0, 34, 4.0);
    B(glowCyan, 0, 104, 2.12, 0.5, 28, 0.2);
    batch.octa(obsidian, px, 127, pz, 4.6, 11.5, 2.4, tridentRy);
    batch.cone(glowCyan, px, 141, pz, 0.45, 3.4, 5);
    // huge halo rings around trident head
    const [hx, hz] = P(0, 0);
    batch.torus(glowCyan, hx, 96, hz, 44, 0.85, 8, 96, tridentRy, 0);
    batch.torus(glowCyan, hx, 96, hz, 36.5, 0.34, 6, 84, tridentRy, 0);
    batch.torus(bronzeDark, hx, 96, hz, 47.2, 1.7, 8, 80, tridentRy, 0);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const rr = i % 4 === 0 ? 44 : 41.6;
      const lx = Math.cos(a) * rr, ly = 96 + Math.sin(a) * rr;
      const c2 = Math.cos(tridentRy), s2 = Math.sin(tridentRy);
      const gx = hx + lx * c2, gz = hz - lx * s2;
      batch.box(glowCyan, gx, ly, gz, i % 4 === 0 ? 1.6 : 0.5, i % 4 === 0 ? 2.6 : 3.4, 0.5, tridentRy, 0, 0);
    }
  }

  // ---- Guardian colossi ---------------------------------------------------
  function guardian(x: number, z: number, h: number, faceAngle: number) {
    const ry = Math.atan2(Math.cos(faceAngle), Math.sin(faceAngle)); // local +z faces outward
    const c = Math.cos(ry), s = Math.sin(ry);
    const P = (lx: number, lz: number) => [x + lx * c + lz * s, z - lx * s + lz * c] as [number, number];
    const B = (m: Mat, lx: number, ly: number, lz: number, sw: number, sh: number, sd: number, rz = 0, rx = 0) => {
      const [wx, wz] = P(lx, lz);
      batch.box(m, wx, ly, wz, sw, sh, sd, ry, rx, rz);
    };
    // pedestal
    B(basalt, 0, 1, 0, h * 0.34, 8, h * 0.3);
    B(obsidian, 0, 5.6, 0, h * 0.28, 2.4, h * 0.24);
    B(glowCyan, 0, 4.54, h * 0.151, h * 0.2, 0.24, 0.12);
    // legs (armored)
    for (const sx of [-1, 1]) {
      B(verdigris, sx * h * 0.075, 8 + h * 0.14, 0, h * 0.085, h * 0.24, h * 0.09);
      B(obsidian, sx * h * 0.075, 8 + h * 0.04, h * 0.02, h * 0.1, h * 0.1, h * 0.13);
    }
    // armoured kilt + belt
    const [cx, cz] = P(0, 0);
    batch.cyl(verdigris, cx, 8 + h * 0.3, cz, h * 0.13, h * 0.18, h * 0.16, 8, ry);
    batch.cyl(bronzeDark, cx, 8 + h * 0.385, cz, h * 0.175, h * 0.165, h * 0.035, 8, ry);
    // torso cuirass
    batch.cyl(obsidian, cx, 8 + h * 0.5, cz, h * 0.17, h * 0.14, h * 0.2, 8, ry);
    B(verdigris, 0, 8 + h * 0.5, h * 0.14, h * 0.2, h * 0.14, h * 0.05);
    B(glowCyan, 0, 8 + h * 0.52, h * 0.17, h * 0.05, h * 0.1, 0.12);
    // pauldrons
    for (const sx of [-1, 1]) {
      const [sx2, sz2] = P(sx * h * 0.21, 0);
      batch.octa(obsidian, sx2, 8 + h * 0.6, sz2, h * 0.1, h * 0.07, h * 0.11, ry);
      batch.cone(bronzeDark, sx2, 8 + h * 0.71, sz2, h * 0.04, h * 0.15, 5);
      // arms
      B(obsidian, sx * h * 0.235, 8 + h * 0.47, h * 0.01, h * 0.075, h * 0.24, h * 0.08);
      B(verdigris, sx * h * 0.24, 8 + h * 0.34, h * 0.035, h * 0.08, h * 0.1, h * 0.1);
    }
    // head / helm with crest
    const [hx, hz] = P(0, 0);
    batch.cyl(obsidian, hx, 8 + h * 0.66, hz, h * 0.085, h * 0.1, h * 0.12, 8, ry);
    B(bronzeDark, 0, 8 + h * 0.725, 0, h * 0.05, h * 0.08, h * 0.19);
    B(glowCyan, 0, 8 + h * 0.665, h * 0.108, h * 0.115, h * 0.016, 0.08);
    for (const sx of [-1, 1]) B(glowCyan, sx * h * 0.038, 8 + h * 0.66, h * 0.11, h * 0.018, h * 0.02, 0.08);
    // shield (left) & trident (right)
    const [shx, shz] = P(-h * 0.3, h * 0.09);
    batch.cyl(verdigris, shx, 8 + h * 0.42, shz, h * 0.16, h * 0.16, h * 0.045, 12, ry, Math.PI / 2, 0);
    batch.torus(bronzeDark, shx, 8 + h * 0.42, shz + h * 0.03, h * 0.13, h * 0.014, 5, 20, ry, 0);
    const [shx2, shz2] = P(-h * 0.3, h * 0.12);
    batch.octa(glowCyan, shx2, 8 + h * 0.42, shz2, h * 0.035, h * 0.06, 0.08, ry);
    const [spx, spz] = P(h * 0.31, h * 0.08);
    batch.cyl(bronzeDark, spx, 8 + h * 0.56, spz, 0.14, 0.2, h * 0.92, 6);
    batch.cyl(obsidian, spx, 8 + h * 0.56, spz, 0.06, 0.08, h * 0.96, 5);
    batch.cone(glowCyan, spx, 8 + h * 1.06, spz, 0.2, 1.2, 4);
    for (const sx of [-1, 1]) {
      B(glowCyan, h * 0.31 + sx * 0.32, 8 + h * 1.0, h * 0.08, 0.14, 1.4, 0.14);
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.45;
    const gx = C.x + Math.cos(a) * 43;
    const gz = C.z + Math.sin(a) * 43;
    guardian(gx, gz, 21 + (i % 2) * 3, a);
  }

  batch.finish(root, lookups);

  // ---- Floating plaza sigil (rotating rune rings above the main dome) -----
  const sigilGroup = new Group();
  sigilGroup.name = 'RUNE_SIGIL';
  sigilGroup.position.set(-9.62, 34, 0);
  const sigilBatch = new Batch();
  sigilBatch.torus(glowCyan, 0, 0, 0, 16, 0.32, 6, 64, 0, Math.PI / 2);
  sigilBatch.torus(glowCyan, 0, 0, 0, 12.2, 0.2, 6, 56, 0, Math.PI / 2);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const rr = 16;
    sigilBatch.box(glowCyan, Math.cos(a) * rr, 0.2, Math.sin(a) * rr, i % 3 === 0 ? 0.5 : 0.28, 0.2, i % 3 === 0 ? 2.4 : 1.3, -a);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const gx = Math.cos(a) * 12.2, gz = Math.sin(a) * 12.2;
    sigilBatch.cone(glowCyan, gx, 0.2, gz, 0.5, 3.4, 4, -a, Math.PI / 2, 0);
  }
  const sigilLookups = new Map<Mat, { source?: [string, number] }>([[glowCyan, { source: ['#5fe6f5', 0.85] }]]);
  const sigilBatchSink = new Batch();
  sigilBatch.finish(sigilGroup as any, sigilLookups);
  void sigilBatchSink;
  root.add(sigilGroup);

  // ---- Bioluminescent motes ------------------------------------------------
  const moteCount = 1500;
  const pos = new Float32Array(moteCount * 3);
  const seed = new Float32Array(moteCount);
  const size = new Float32Array(moteCount);
  const rr = rng(77413);
  for (let i = 0; i < moteCount; i += 1) {
    pos[i * 3] = -75 + rr() * 200;
    pos[i * 3 + 1] = 1 + rr() * 92;
    pos[i * 3 + 2] = -135 + rr() * 235;
    seed[i] = rr();
    size[i] = 4.0 + rr() * 10.0;
  }
  const moteGeo = new BufferGeometry();
  moteGeo.setAttribute('position', new BufferAttribute(pos, 3));
  moteGeo.setAttribute('aSeed', new BufferAttribute(seed, 1));
  moteGeo.setAttribute('aSize', new BufferAttribute(size, 1));
  const moteMat = new ShaderMaterial({
    uniforms: { uTime: time, uHeight: { value: 92 } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    fog: false,
    vertexShader: `attribute float aSeed; attribute float aSize; uniform float uTime; uniform float uHeight;
      varying float vTw; varying float vWarm;
      void main(){
        vec3 p = position;
        p.y = mod(p.y + uTime * (0.45 + aSeed * 1.1), uHeight);
        p.x += sin(uTime * 0.22 + aSeed * 31.0) * 2.2;
        p.z += cos(uTime * 0.19 + aSeed * 23.0) * 2.2;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aSize * (120.0 / max(4.0, -mv.z)), 1.2, 13.0);
        vTw = 0.45 + 0.55 * sin(uTime * (1.1 + aSeed * 2.2) + aSeed * 40.0);
        vWarm = step(0.94, fract(aSeed * 37.0));
      }`,
    fragmentShader: `varying float vTw; varying float vWarm;
      void main(){
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d);
        if (r > 0.5) discard;
        float core = pow(1.0 - r * 2.0, 2.4);
        vec3 cold = vec3(0.42, 0.92, 1.0);
        vec3 warm = vec3(1.0, 0.62, 0.30);
        gl_FragColor = vec4(mix(cold, warm, vWarm) * (0.55 + 0.75 * vTw), core * (0.35 + 0.45 * vTw));
      }`,
  });
  const motes = new Points(moteGeo, moteMat);
  motes.name = 'BIOLUMINESCENT_MOTES';
  motes.frustumCulled = false;
  motes.renderOrder = 6;
  root.add(motes);

  for (const y of yields) {
    try { bloom.addSource(y.mesh, y.color, y.strength); } catch { /* bloom hooks optional */ }
  }
  yields.length = 0;

  return {
    root,
    update(dt: number) {
      sigilGroup.rotation.y += dt * 0.16;
      sigilGroup.position.y = 34 + Math.sin(time.value * 0.6) * 0.6;
    },
  };
}


// ---------------------------------------------------------------------------
// Replacement props: trident altar (replaces the seahorse fountain) and an
// armoured Atlantean sentinel (replaces the cheerful holiday visitor).
// ---------------------------------------------------------------------------
function localMats(environment?: any) {
  const basalt = new MeshStandardMaterial({ name: 'Altar basalt', color: '#090e12', roughness: 0.8, metalness: 0.32 });
  const obsidian = new MeshStandardMaterial({ name: 'Altar obsidian', color: '#1a2c33', roughness: 0.4, metalness: 0.66 });
  const bronze = new MeshStandardMaterial({ name: 'Altar bronze', color: '#43372a', roughness: 0.45, metalness: 0.76 });
  const verdigris = new MeshStandardMaterial({ name: 'Altar verdigris', color: '#1c4a45', roughness: 0.52, metalness: 0.55 });
  const cloth = new MeshStandardMaterial({ name: 'Sentinel cloak', color: '#070c10', roughness: 0.92, metalness: 0.05, side: 2 as any });
  const glow = new MeshBasicMaterial({ name: 'Altar rune', color: '#77f2ff', fog: false, toneMapped: false });
  if (environment) for (const m of [basalt, obsidian, bronze, verdigris]) { m.envMap = environment; m.envMapIntensity = 0.55; }
  return { basalt, obsidian, bronze, verdigris, cloth, glow };
}

export function buildTridentAltar(bloom: any, environment?: any) {
  const group = new Group();
  group.name = 'TRIDENT_ALTAR';
  const m = localMats(environment);
  const batch = new Batch();
  const y0 = 0;
  // stepped plinth
  batch.box(m.basalt, 0, y0 + 0.26, 0, 4.6, 0.52, 4.6);
  batch.box(m.obsidian, 0, y0 + 0.78, 0, 3.7, 0.5, 3.7);
  batch.box(m.basalt, 0, y0 + 1.28, 0, 2.9, 0.5, 2.9);
  batch.torus(m.glow, 0, y0 + 1.56, 0, 1.5, 0.05, 5, 36, 0, Math.PI / 2);
  batch.cyl(m.obsidian, 0, y0 + 2.35, 0, 1.12, 1.38, 1.6, 8);
  batch.torus(m.verdigris, 0, y0 + 2.08, 0, 1.42, 0.1, 6, 24, 0, Math.PI / 2);
  batch.torus(m.bronze, 0, y0 + 3.02, 0, 1.14, 0.08, 6, 24, 0, Math.PI / 2);
  // central stone shaft with rune seam + bronze bands
  batch.cyl(m.bronze, 0, y0 + 4.42, 0, 0.28, 0.46, 2.55, 8);
  batch.cyl(m.obsidian, 0, y0 + 4.42, 0, 0.18, 0.2, 2.6, 6);
  for (const yy of [3.45, 4.1, 4.75, 5.4]) batch.torus(m.glow, 0, y0 + yy, 0, 0.5, 0.055, 5, 18, 0, Math.PI / 2);
  for (const y of [3.62, 4.42, 5.22]) {
    for (const [ax, az] of [[0.34, 0], [-0.34, 0], [0, 0.34], [0, -0.34]]) {
      batch.box(m.glow, ax, y0 + y, az, ax ? 0.05 : 0.16, 0.62, ax ? 0.16 : 0.05);
    }
  }
  // crossed double trident crown (visible from every side)
  for (const ry of [0, Math.PI / 2]) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const P = (lx: number, lz: number) => [lx * c + lz * s, 0, -lx * s + lz * c] as [number, number, number];
    const addBox = (mat: Mat, lx: number, ly: number, lz: number, w: number, h: number, d: number, rz = 0) => {
      const [wx, , wz] = P(lx, lz);
      batch.box(mat, wx, y0 + ly, wz, w, h, d, ry, 0, rz);
    };
    addBox(m.bronze, 0, 6.35, 0, 0.24, 1.3, 0.24);
    addBox(m.bronze, 0, 5.62, 0, 2.0, 0.26, 0.3);
    addBox(m.glow, 0, 5.62, 0.17, 1.7, 0.08, 0.05);
    // centre prong
    addBox(m.bronze, 0, 7.2, 0, 0.22, 1.0, 0.22);
    addBox(m.obsidian, 0, 7.95, 0, 0.5, 0.9, 0.24);
    addBox(m.glow, 0, 8.5, 0, 0.1, 0.5, 0.1);
    for (const sx of [-1, 1]) {
      addBox(m.bronze, sx * 0.64, 6.36, 0, 0.2, 0.52, 0.2, sx * 0.66);
      addBox(m.bronze, sx * 0.98, 6.64, 0, 0.18, 0.86, 0.18);
      addBox(m.obsidian, sx * 0.98, 7.28, 0, 0.4, 0.66, 0.22);
      addBox(m.glow, sx * 0.98, 7.68, 0, 0.08, 0.36, 0.08);
    }
  }
  // hovering halo around the trident head
  batch.torus(m.glow, 0, y0 + 6.55, 0, 2.35, 0.07, 6, 48, 0, Math.PI / 2);
  batch.torus(m.verdigris, 0, y0 + 6.48, 0, 2.62, 0.12, 6, 40, 0, Math.PI / 2);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    batch.box(m.glow, Math.cos(a) * 2.35, y0 + 6.55, Math.sin(a) * 2.35, i % 5 === 0 ? 0.34 : 0.14, 0.28, i % 5 === 0 ? 0.8 : 0.42, -a);
  }
  const lookups = new Map<Mat, { cast?: boolean; source?: [string, number] }>([
    [m.basalt, { cast: true }], [m.obsidian, { cast: true }], [m.bronze, { cast: true }], [m.verdigris, { cast: true }],
    [m.glow, { source: ['#5fe6f5', 0.85] }],
  ]);
  batch.finish(group, lookups);
  for (const y of yields) { try { bloom?.addSource(y.mesh, y.color, y.strength); } catch { /* optional */ } }
  yields.length = 0;
  return group;
}

export function buildSentinelAvatar(bloom: any, environment?: any) {
  const group = new Group();
  group.name = 'ATLANTEAN_SENTINEL';
  const m = localMats(environment);
  const lookups = new Map<Mat, { cast?: boolean; source?: [string, number] }>([
    [m.basalt, { cast: true }], [m.obsidian, { cast: true }], [m.bronze, { cast: true }], [m.verdigris, { cast: true }],
    [m.cloth, { cast: true }], [m.glow, { source: ['#5fe6f5', 0.55] }],
  ]);
  const flush = (g: Group, batch: Batch) => {
    batch.finish(g, lookups);
    for (const y of yields) { try { bloom?.addSource(y.mesh, y.color, y.strength); } catch { /* optional */ } }
    yields.length = 0;
  };
  // torso / core body
  const core = new Group();
  const body = new Batch();
  body.box(m.obsidian, 0, 0.98, 0, 0.4, 0.44, 0.24);
  body.box(m.verdigris, 0, 0.94, 0.125, 0.26, 0.24, 0.03);
  body.box(m.glow, 0, 0.98, 0.145, 0.05, 0.17, 0.02);
  body.box(m.bronze, 0, 0.76, 0, 0.36, 0.09, 0.25);
  body.box(m.obsidian, 0, 0.62, 0, 0.3, 0.2, 0.22);
  // pauldrons
  for (const sx of [-1, 1]) {
    body.octa(m.obsidian, sx * 0.27, 1.12, 0, 0.13, 0.11, 0.14);
    body.cone(m.bronze, sx * 0.3, 1.24, 0, 0.05, 0.16, 5);
    body.box(m.verdigris, sx * 0.255, 1.03, 0.02, 0.1, 0.1, 0.18);
  }
  // high collar + neck
  body.box(m.bronze, 0, 1.22, -0.02, 0.24, 0.1, 0.18);
  // back sigil visible in third-person
  body.box(m.glow, 0, 1.02, -0.15, 0.045, 0.22, 0.025);
  body.box(m.glow, 0, 1.09, -0.15, 0.16, 0.035, 0.025);
  body.box(m.bronze, 0, 1.0, -0.13, 0.2, 0.28, 0.025);
  // helmet
  body.cyl(m.obsidian, 0, 1.36, 0, 0.1, 0.12, 0.17, 8);
  body.box(m.bronze, 0, 1.47, -0.01, 0.035, 0.14, 0.22);
  body.box(m.obsidian, 0, 1.32, 0.098, 0.15, 0.06, 0.04);
  body.box(m.glow, 0, 1.36, 0.116, 0.12, 0.02, 0.012);
  for (const sx of [-1, 1]) body.box(m.glow, sx * 0.042, 1.345, 0.113, 0.022, 0.018, 0.012);
  flush(core, body);
  group.add(core);

  // cloak
  const cloakPivot = new Group();
  cloakPivot.position.set(0, 1.14, -0.14);
  const cloakBatch = new Batch();
  cloakBatch.box(m.cloth, 0, -0.34, -0.04, 0.42, 0.72, 0.028, 0, 0.1, 0);
  cloakBatch.box(m.cloth, 0, -0.7, -0.1, 0.36, 0.1, 0.024);
  flush(cloakPivot as any, cloakBatch);
  cloakPivot.position.y = 1.14;
  group.add(cloakPivot);

  // limbs
  function limb(px: number, py: number, build: (b: Batch) => void) {
    const pivot = new Group();
    pivot.position.set(px, py, 0);
    const b = new Batch();
    build(b);
    flush(pivot as any, b);
    group.add(pivot);
    return pivot;
  }
  const legBuild = (sx: number) => (b: Batch) => {
    b.box(m.obsidian, 0, -0.12, 0, 0.13, 0.26, 0.15);
    b.box(m.verdigris, 0, -0.1, 0.075, 0.1, 0.18, 0.025);
    b.box(m.bronze, 0, -0.24, 0.01, 0.14, 0.06, 0.17);
    b.box(m.obsidian, 0, -0.38, 0.005, 0.12, 0.26, 0.13);
    b.box(m.obsidian, 0, -0.54, 0.03, 0.13, 0.1, 0.22);
    b.box(m.bronze, 0, -0.49, 0.1, 0.14, 0.04, 0.08);
    if (sx < 0) b.octa(m.bronze, -0.07, -0.27, 0.07, 0.05, 0.08, 0.05);
  };
  const legL = limb(-0.11, 0.62, legBuild(-1));
  const legR = limb(0.11, 0.62, legBuild(1));
  const armBuild = (sx: number) => (b: Batch) => {
    b.box(m.obsidian, 0, -0.14, 0, 0.11, 0.27, 0.12);
    b.box(m.verdigris, 0, -0.1, 0.065, 0.09, 0.14, 0.03);
    b.box(m.bronze, 0, -0.3, 0, 0.13, 0.06, 0.14);
    b.box(m.obsidian, 0, -0.42, 0.02, 0.1, 0.24, 0.11);
    b.box(m.obsidian, 0, -0.56, 0.02, 0.1, 0.08, 0.12);
  };
  const armL = limb(-0.3, 1.15, armBuild(-1));
  const armR = limb(0.3, 1.15, (b) => {
    armBuild(1)(b);
    // trident spear held upright
    b.cyl(m.bronze, 0.09, 0.22, 0.12, 0.022, 0.028, 1.86, 6);
    b.box(m.bronze, 0.09, 1.2, 0.12, 0.24, 0.05, 0.07);
    for (const [dx, h] of [[-0.09, 0.34], [0, 0.48], [0.09, 0.34]] as [number, number][]) {
      b.box(m.obsidian, 0.09 + dx, 1.42 + h / 2 - 0.16, 0.12, 0.035, h, 0.05);
      b.box(m.glow, 0.09 + dx, 1.42 + h - 0.16, 0.14, 0.02, 0.12, 0.02);
    }
    b.box(m.glow, 0.09, 0.78, 0.14, 0.03, 0.16, 0.02);
  });

  return {
    group,
    update(t: number, speed = 0, grounded = true) {
      const amp = Math.min(1, Math.max(0, speed) / 3.2);
      const cycle = t * (4.2 + amp * 3.2);
      const swing = Math.sin(cycle) * 0.55 * amp;
      legL.rotation.x = swing;
      legR.rotation.x = -swing;
      armL.rotation.x = -swing * 0.7;
      armR.rotation.x = swing * 0.18 - 0.06;
      core.position.y = Math.abs(Math.sin(cycle)) * 0.035 * amp + Math.sin(t * 1.8) * 0.008;
      group.position.y = grounded ? 0 : 0.02;
      cloakPivot.rotation.x = 0.08 + Math.sin(t * 1.5) * 0.03 + amp * 0.14;
      cloakPivot.rotation.z = Math.sin(t * 1.1 + 0.7) * 0.05;
    },
  };
}
