import * as THREE from "three";
import { createHeartTree } from "./heart-tree";
import { loadAlleyPbr, tiled } from "./pbr";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Street centerlines and landmark coordinates come from the map data. Courtyard
// architecture is a deliberately stylized reconstruction, not a measured survey.
const ORIGIN = { lng: 119.2916, lat: 26.085 };
const METERS_LAT = 111_320;
const METERS_LNG = METERS_LAT * Math.cos((ORIGIN.lat * Math.PI) / 180);
export const project = (lng, lat) => ({
  x: (lng - ORIGIN.lng) * METERS_LNG,
  z: (ORIGIN.lat - lat) * METERS_LAT,
});

function random(seed = 74913) {
  return () => {
    seed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    seed ^= seed + Math.imul(seed ^ (seed >>> 7), 61 | seed);
    return ((seed ^ (seed >>> 14)) >>> 0) / 4294967296;
  };
}

// A low curved roof, with gently lifted eaves and a crisp central ridge.
function makeRoofGeometry() {
  const positions = [],
    uvs = [],
    indices = [];
  const xs = [-0.5, -0.46, -0.25, 0, 0.25, 0.46, 0.5];
  const zs = [-0.5, -0.44, -0.28, 0, 0.28, 0.44, 0.5];
  for (let zi = 0; zi < zs.length; zi++)
    for (let xi = 0; xi < xs.length; xi++) {
      const x = xs[xi],
        z = zs[zi];
      const y =
        1 -
        Math.abs(z) * 2 +
        (Math.abs(z) > 0.43 ? 0.105 : 0) +
        (Math.abs(x) > 0.46 ? 0.055 : 0);
      positions.push(x, y, z);
      // ~0.3 m clay tiles across the roof once the instance scale is applied
      uvs.push((x + 0.5) * 6, (z + 0.5) * 4.5);
    }
  for (let z = 0; z < zs.length - 1; z++)
    for (let x = 0; x < xs.length - 1; x++) {
      const a = z * xs.length + x,
        b = a + 1,
        c = a + xs.length,
        d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Normalized Fujian saddle-shaped fire wall. The curved stepped profile is
// deliberately exaggerated so it survives a district-scale view.
function makeSaddleWall() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.54, -0.08);
  shape.lineTo(-0.54, 0.2);
  shape.quadraticCurveTo(-0.45, 0.31, -0.36, 0.21);
  shape.quadraticCurveTo(-0.24, 0.26, -0.17, 0.55);
  shape.lineTo(-0.1, 0.55);
  shape.quadraticCurveTo(0, 0.75, 0.1, 0.55);
  shape.lineTo(0.17, 0.55);
  shape.quadraticCurveTo(0.24, 0.26, 0.36, 0.21);
  shape.quadraticCurveTo(0.45, 0.31, 0.54, 0.2);
  shape.lineTo(0.54, -0.08);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.045,
    bevelEnabled: false,
    curveSegments: 5,
  });
  // shape horizontal coordinate becomes world Z; extrusion becomes X.
  geometry.rotateY(Math.PI / 2);
  geometry.translate(-0.0225, 0, 0);
  return geometry;
}

// Tile coping band that follows the saddle wall's curved crest (马鞍墙瓦压顶).
// The white wall silhouette alone reads as a paper cut-out; the dark grey band
// is what gives the gable its traditional layered edge.
function makeSaddleCap() {
  const pts = [];
  const quad = (p0, c, p1, n) => {
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t;
      pts.push([
        u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0],
        u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1],
      ]);
    }
  };
  // Ends curl slightly upward (燕尾收翘) like real Fujian coping.
  pts.push([-0.565, 0.3]);
  quad([-0.54, 0.2], [-0.45, 0.31], [-0.36, 0.21], 2);
  quad([-0.36, 0.21], [-0.24, 0.26], [-0.17, 0.55], 2);
  pts.push([-0.1, 0.55]);
  quad([-0.1, 0.55], [0, 0.75], [0.1, 0.55], 2);
  pts.push([0.17, 0.55]);
  quad([0.17, 0.55], [0.24, 0.26], [0.36, 0.21], 2);
  quad([0.36, 0.21], [0.45, 0.31], [0.54, 0.2], 2);
  pts.push([0.565, 0.3]);
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1] + 0.02);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1] + 0.02);
  for (let i = pts.length - 1; i >= 0; i--) shape.lineTo(pts[i][0], pts[i][1] - 0.095);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.07,
    bevelEnabled: false,
  });
  geometry.rotateY(Math.PI / 2);
  geometry.translate(-0.035, 0, 0);
  return geometry;
}

// Alternative stepped saddle gable (马鞍墙叠涩式). Mixing two profiles stops every
// roofline from reading as the same extruded outline.
function makeSaddleWallB() {
  const shape = new THREE.Shape();
  const steps = [
    [-0.54, -0.08], [-0.54, 0.28], [-0.46, 0.28], [-0.46, 0.36], [-0.38, 0.36],
    [-0.38, 0.45], [-0.29, 0.45], [-0.29, 0.55], [-0.2, 0.55], [-0.2, 0.66],
    [-0.11, 0.66], [-0.11, 0.78], [0.11, 0.78], [0.11, 0.66], [0.2, 0.66],
    [0.2, 0.55], [0.29, 0.55], [0.29, 0.45], [0.38, 0.45], [0.38, 0.36],
    [0.46, 0.36], [0.46, 0.28], [0.54, 0.28], [0.54, -0.08],
  ];
  shape.moveTo(steps[0][0], steps[0][1]);
  for (let i = 1; i < steps.length; i++) shape.lineTo(steps[i][0], steps[i][1]);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.045,
    bevelEnabled: false,
  });
  geometry.rotateY(Math.PI / 2);
  geometry.translate(-0.0225, 0, 0);
  return geometry;
}

function makeSaddleCapB() {
  const pts = [
    [-0.565, 0.33], [-0.54, 0.28], [-0.46, 0.28], [-0.46, 0.36], [-0.38, 0.36],
    [-0.38, 0.45], [-0.29, 0.45], [-0.29, 0.55], [-0.2, 0.55], [-0.2, 0.66],
    [-0.11, 0.66], [-0.11, 0.78], [0.11, 0.78], [0.11, 0.66], [0.2, 0.66],
    [0.2, 0.55], [0.29, 0.55], [0.29, 0.45], [0.38, 0.45], [0.38, 0.36],
    [0.46, 0.36], [0.46, 0.28], [0.54, 0.28], [0.565, 0.33],
  ];
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1] + 0.015);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1] + 0.015);
  for (let i = pts.length - 1; i >= 0; i--) shape.lineTo(pts[i][0], pts[i][1] - 0.05);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: false,
  });
  geometry.rotateY(Math.PI / 2);
  geometry.translate(-0.03, 0, 0);
  return geometry;
}

// Ridge-end horn (翘角): 0.6 m long, 0.82 m tall, extruded across the ridge.
function makeRidgeEnd() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.6, 0);
  shape.quadraticCurveTo(0.66, 0.2, 0.42, 0.28);
  shape.quadraticCurveTo(0.26, 0.4, 0.1, 0.82);
  shape.lineTo(0, 0.74);
  shape.quadraticCurveTo(0.14, 0.42, 0, 0.26);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: false,
    curveSegments: 3,
  });
  geometry.translate(0, 0, -0.08);
  return geometry;
}

// Waist eave (腰檐): a 1 m lean-to tile strip that slopes from the wall down
// toward the street. Local +Z points outward; scaled per shopfront edge.
function makeEaveStrip() {
  const positions = [
    -0.5, 0.16, 0, 0.5, 0.16, 0, 0.5, 0, 1,
    -0.5, 0.16, 0, 0.5, 0, 1, -0.5, 0, 1,
    -0.5, 0, 1, 0.5, 0, 1, 0.5, -0.14, 1,
    -0.5, 0, 1, 0.5, -0.14, 1, -0.5, -0.14, 1,
  ];
  const uvs = [
    0, 0, 6, 0, 6, 2.4, 0, 0, 6, 2.4, 0, 2.4,
    0, 2.4, 6, 2.4, 6, 2.62, 0, 2.4, 6, 2.62, 0, 2.62,
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}

// Leaf cluster with a noise-displaced surface, so foliage silhouettes read as
// irregular leafy puffs instead of smooth icosahedrons.
function makeLeafPuff() {
  const geometry = new THREE.IcosahedronGeometry(1, 1);
  const pos = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n =
      Math.sin(v.x * 5.3 + v.y * 3.1) * 0.13 +
      Math.sin(v.y * 6.7 + v.z * 4.3) * 0.12 +
      Math.sin(v.z * 4.1 + v.x * 7.3) * 0.1;
    v.multiplyScalar(1 + n);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Three crossed alpha-cutout quads: leaf cards that break up the canopy edge.
function makeLeafCards() {
  const parts = [];
  const horizontal = new THREE.PlaneGeometry(1, 1);
  horizontal.rotateX(Math.PI / 2);
  parts.push(horizontal);
  for (const ry of [0, Math.PI / 2]) {
    const vertical = new THREE.PlaneGeometry(1, 1);
    vertical.rotateY(ry);
    parts.push(vertical);
  }
  return mergeGeometries(parts);
}

// Low-poly pedestrian: capsule limbs and torso merged into one geometry with
// the feet at y = 0.
function makePersonBody() {
  const parts = [];
  const capsule = (r, len, x, y, z, flat = 1) => {
    const g = new THREE.CapsuleGeometry(r, len, 2, 6);
    if (flat !== 1) g.scale(1, 1, flat);
    g.translate(x, y, z);
    parts.push(g);
  };
  capsule(0.08, 0.62, -0.1, 0.4, 0);
  capsule(0.08, 0.62, 0.1, 0.4, 0);
  capsule(0.2, 0.42, 0, 1.13, 0, 0.72);
  capsule(0.065, 0.46, -0.27, 1.08, 0);
  capsule(0.065, 0.46, 0.27, 1.08, 0);
  return mergeGeometries(parts);
}

// Weathered garden rock (假山): noise-displaced icosahedron.
function makeRock() {
  const geometry = new THREE.IcosahedronGeometry(1, 1);
  const pos = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n =
      Math.sin(v.x * 3.1 + v.y * 2.3) * 0.22 +
      Math.sin(v.y * 4.7 + v.z * 3.9) * 0.18 +
      Math.cos(v.z * 5.3 + v.x * 2.7) * 0.16;
    v.multiplyScalar(1 + n);
    pos.setXYZ(i, v.x, v.y * 0.82, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function createBatches(group, materials) {
  const geometries = {
    box: new THREE.BoxGeometry(1, 1, 1),
    roof: makeRoofGeometry(),
    saddle: makeSaddleWall(),
    saddleB: makeSaddleWallB(),
    saddleCap: makeSaddleCap(),
    saddleCapB: makeSaddleCapB(),
    ridgeEnd: makeRidgeEnd(),
    eaveStrip: makeEaveStrip(),
    leaf: makeLeafPuff(),
    leafCard: makeLeafCards(),
    body: makePersonBody(),
    rock: makeRock(),
    disc: new THREE.CylinderGeometry(1, 1, 1, 10),
    trunk: new THREE.CylinderGeometry(0.7, 1, 1, 6),
    sphere: new THREE.SphereGeometry(1, 7, 5),
    pot: new THREE.CylinderGeometry(0.36, 0.27, 0.62, 8),
  };
  const batches = new Map();
  const dummy = new THREE.Object3D();
  const add = (geometry, material, x, y, z, sx, sy, sz, rotation = 0) => {
    const key = `${geometry}:${material}`;
    if (!batches.has(key))
      batches.set(key, { geometry, material, matrices: [] });
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rotation, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    batches.get(key).matrices.push(dummy.matrix.clone());
  };
  const finish = () => {
    for (const { geometry, material, matrices } of batches.values()) {
      const mesh = new THREE.InstancedMesh(
        geometries[geometry],
        materials[material],
        matrices.length,
      );
      matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
      if (geometry === "roof") {
        // Per-roof clay tone: cool blue-grey, sun-bleached warm grey or mossy.
        const tint = new THREE.Color();
        const r = random(7321);
        matrices.forEach((_, index) => {
          const b = 0.8 + r() * 0.26;
          const k = r();
          if (k < 0.34) tint.setRGB(0.86 * b, 0.9 * b, 0.96 * b);
          else if (k < 0.58) tint.setRGB(0.99 * b, 0.95 * b, 0.89 * b);
          else if (k < 0.78) tint.setRGB(0.88 * b, 0.93 * b, 0.85 * b);
          else tint.setRGB(0.94 * b, 0.94 * b, 0.94 * b);
          mesh.setColorAt(index, tint);
        });
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
      mesh.castShadow = geometry !== "sphere" && geometry !== "leafCard";
      mesh.receiveShadow = true;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
  };
  return { add, finish, geometries };
}

function roadRibbon(path, width, y, material, group) {
  if (path.length < 2) return;
  const vertices = [],
    uv = [],
    indices = [];
  let distance = 0;
  for (let i = 0; i < path.length; i++) {
    const prev = path[Math.max(0, i - 1)],
      next = path[Math.min(path.length - 1, i + 1)];
    const dx = next[0] - prev[0],
      dz = next[1] - prev[1],
      length = Math.hypot(dx, dz) || 1;
    const nx = ((-dz / length) * width) / 2,
      nz = ((dx / length) * width) / 2;
    if (i)
      distance += Math.hypot(
        path[i][0] - path[i - 1][0],
        path[i][1] - path[i - 1][1],
      );
    vertices.push(
      path[i][0] + nx,
      y,
      path[i][1] + nz,
      path[i][0] - nx,
      y,
      path[i][1] - nz,
    );
    uv.push(0, distance / 3.4, width / 3.4, distance / 3.4);
    if (i) {
      const b = i * 2;
      indices.push(b - 2, b, b - 1, b - 1, b, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3),
  );
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "road-ribbon";
  mesh.receiveShadow = true;
  group.add(mesh);
}

function segmentHitsBox(a, b, minX, maxX, minZ, maxZ) {
  let low = 0,
    high = 1;
  const dx = b[0] - a[0],
    dz = b[1] - a[1];
  for (const [p, q] of [
    [-dx, a[0] - minX],
    [dx, maxX - a[0]],
    [-dz, a[1] - minZ],
    [dz, maxZ - a[1]],
  ]) {
    if (Math.abs(p) < 0.00001) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) low = Math.max(low, r);
      else high = Math.min(high, r);
      if (low > high) return false;
    }
  }
  return true;
}

function pointRoadDistance(x, z, roads) {
  let nearest = { distance: Infinity, width: 0, road: null };
  for (const road of roads)
    for (let i = 1; i < road.path.length; i++) {
      const a = road.path[i - 1],
        b = road.path[i];
      const dx = b[0] - a[0],
        dz = b[1] - a[1];
      const t = THREE.MathUtils.clamp(
        ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1),
        0,
        1,
      );
      const distance = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
      if (distance < nearest.distance)
        nearest = { distance, width: road.width, road };
    }
  return nearest;
}

function inPolygon(x, z, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i],
      b = polygon[j];
    if (
      a[1] > z !== b[1] > z &&
      x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]
    )
      inside = !inside;
  }
  return inside;
}

function roundRect(width, depth, radius) {
  const s = new THREE.Shape(),
    x = -width / 2,
    y = -depth / 2;
  s.moveTo(x + radius, y);
  s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius);
  s.lineTo(x + width, y + depth - radius);
  s.quadraticCurveTo(x + width, y + depth, x + width - radius, y + depth);
  s.lineTo(x + radius, y + depth);
  s.quadraticCurveTo(x, y + depth, x, y + depth - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

async function loadJson(url) {
  const response = await fetch(url);
  if (!response.ok)
    throw new Error(`地图资源加载失败：${url}（${response.status}）`);
  return response.json();
}

export async function createDistrict({ scene, onProgress = (_p: number) => {} }: { scene: any; onProgress?: (progress: number) => void }) {
  onProgress(0.08);
  const [map, placesData] = await Promise.all([
    loadJson(`${import.meta.env.BASE_URL}data/map.geojson`),
    loadJson(`${import.meta.env.BASE_URL}data/places.json`),
  ]);
  if (!map.features?.length || !placesData.length)
    throw new Error("地图数据不完整，请检查 data 目录。");
  const group = new THREE.Group();
  group.name = "三坊七巷 · 建筑示意沙盘";
  scene.add(group);
  const pbr = await loadAlleyPbr();
  const leafTexture = () => {
    const texture = pbr.leaves.map.clone();
    texture.repeat.set(1.6, 1.6);
    texture.needsUpdate = true;
    return texture;
  };
  const leafMaterial = (color: string) =>
    new THREE.MeshStandardMaterial({
      color,
      map: leafTexture(),
      alphaTest: 0.01,
      alphaToCoverage: true,
      side: THREE.DoubleSide,
      roughness: 0.84,
    });
  // Alpha-cutout leaf cards for canopy edges: one un-tiled atlas per quad.
  const leafCardMaterial = (color: string) => {
    const texture = pbr.leaves.map.clone();
    texture.needsUpdate = true;
    return new THREE.MeshStandardMaterial({
      color,
      map: texture,
      alphaTest: 0.32,
      alphaToCoverage: true,
      side: THREE.DoubleSide,
      roughness: 0.86,
    });
  };
  const plasterMaterial = (color: string) =>
    new THREE.MeshStandardMaterial({
      color,
      map: pbr.plaster.map,
      normalMap: pbr.plaster.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.94,
    });
  const pavingMaterial = (color: string) => {
    const set = tiled(pbr.paving);
    return new THREE.MeshStandardMaterial({
      color,
      map: set.map,
      normalMap: set.normalMap,
      roughnessMap: set.roughnessMap,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughness: 1,
      metalness: 0,
    });
  };
  const roofSet = tiled(pbr.roof);
  const woodSet = tiled(pbr.wood);
  const stoneSet = tiled(pbr.stone, 2, 1);
  const groundSet = tiled(pbr.stone, 0.1, 0.1);
  const baseSet = tiled(pbr.cobble, 0.12, 0.12);
  const courtSet = tiled(pbr.cobble, 2, 2);
  const grassSet = tiled(pbr.grass, 0.5, 0.5);
  const roofParams = {
    color: "#ffffff",
    map: roofSet.map,
    normalMap: roofSet.normalMap,
    roughnessMap: roofSet.roughnessMap,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughness: 1,
    metalness: 0,
    side: THREE.DoubleSide,
  };
  // Double-leaf timber door: panelled leaves, battens, studs and brass rings,
  // painted to a canvas once so every door carries real joinery detail without
  // extra geometry.
  const makeDoorTexture = () => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 384;
    const g = c.getContext("2d")!;
    g.fillStyle = "#5c3d27";
    g.fillRect(0, 0, 256, 384);
    let s = 17;
    const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 140; i++) {
      const x = rnd() * 256;
      g.strokeStyle = `rgba(${rnd() < 0.5 ? "28,16,9" : "150,112,74"},${0.04 + rnd() * 0.09})`;
      g.lineWidth = 1 + rnd() * 1.6;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + (rnd() - 0.5) * 14, 128, x + (rnd() - 0.5) * 14, 256, x + (rnd() - 0.5) * 8, 384);
      g.stroke();
    }
    g.strokeStyle = "#382214";
    g.lineWidth = 18;
    g.strokeRect(9, 9, 238, 366);
    // recessed panels on each leaf
    for (const lx of [20, 140]) {
      for (const [py, ph] of [[26, 104], [144, 92], [250, 108]]) {
        g.strokeStyle = "rgba(30,17,9,0.85)";
        g.lineWidth = 6;
        g.strokeRect(lx, py, 96, ph);
        g.strokeStyle = "rgba(255,214,160,0.14)";
        g.lineWidth = 2;
        g.strokeRect(lx + 4, py + 4, 88, ph - 8);
      }
    }
    g.fillStyle = "#33200f";
    g.fillRect(126, 14, 5, 356);
    g.fillRect(14, 136, 228, 9);
    g.fillRect(14, 244, 228, 9);
    // brass ring handles and studs
    for (const hx of [104, 152]) {
      g.strokeStyle = "#b98d3e";
      g.lineWidth = 5;
      g.beginPath();
      g.arc(hx, 192, 13, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = "#b98d3e";
      g.beginPath();
      g.arc(hx, 178, 5, 0, Math.PI * 2);
      g.fill();
    }
    for (const sx of [34, 102, 154, 222])
      for (const sy of [54, 288])
        if (Math.abs(sx - 128) > 30) {
          g.fillStyle = "#9d7836";
          g.beginPath();
          g.arc(sx, sy, 4.5, 0, Math.PI * 2);
          g.fill();
        }
    const gr = g.createLinearGradient(0, 320, 0, 384);
    gr.addColorStop(0, "rgba(0,0,0,0)");
    gr.addColorStop(1, "rgba(0,0,0,0.32)");
    g.fillStyle = gr;
    g.fillRect(0, 320, 256, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  };

  // Timber lattice windows (木格窗): warm paper panes behind a carved lattice,
  // with a matching emissive map for night glow.
  const makeLatticeWindow = (diagonal: boolean) => {
    const size = 384;
    const albedo = document.createElement("canvas");
    const emissive = document.createElement("canvas");
    albedo.width = albedo.height = emissive.width = emissive.height = size;
    const a = albedo.getContext("2d")!;
    const e = emissive.getContext("2d")!;
    const ag = a.createRadialGradient(192, 180, 24, 192, 192, 260);
    ag.addColorStop(0, "#b69c72");
    ag.addColorStop(0.65, "#93795a");
    ag.addColorStop(1, "#6b563f");
    a.fillStyle = ag;
    a.fillRect(0, 0, size, size);
    e.fillStyle = "#000000";
    e.fillRect(0, 0, size, size);
    const eg = e.createRadialGradient(192, 180, 20, 192, 192, 260);
    eg.addColorStop(0, "#eab068");
    eg.addColorStop(0.6, "#b9743a");
    eg.addColorStop(1, "#5c3418");
    e.fillStyle = eg;
    e.fillRect(0, 0, size, size);
    const drawLattice = (ctx: CanvasRenderingContext2D, wood: string, edge: string) => {
      ctx.strokeStyle = wood;
      ctx.fillStyle = wood;
      ctx.lineCap = "butt";
      // outer frame
      ctx.lineWidth = 34;
      ctx.strokeRect(17, 17, size - 34, size - 34);
      ctx.strokeStyle = edge;
      ctx.lineWidth = 3;
      ctx.strokeRect(37, 37, size - 74, size - 74);
      ctx.strokeStyle = wood;
      const inner = size - 76;
      const ox = 38, oy = 38;
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, oy, inner, inner);
      ctx.clip();
      if (diagonal) {
        ctx.lineWidth = 13;
        for (let k = -inner; k < inner * 2; k += 66) {
          ctx.beginPath();
          ctx.moveTo(ox + k, oy);
          ctx.lineTo(ox + k + inner, oy + inner);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(ox + k, oy + inner);
          ctx.lineTo(ox + k + inner, oy);
          ctx.stroke();
        }
      } else {
        // 步步锦: 3x4 grid with an inner square in alternating cells
        ctx.lineWidth = 14;
        for (const fx of [1 / 3, 2 / 3]) {
          ctx.beginPath();
          ctx.moveTo(ox + inner * fx, oy);
          ctx.lineTo(ox + inner * fx, oy + inner);
          ctx.stroke();
        }
        for (const fy of [0.25, 0.5, 0.75]) {
          ctx.beginPath();
          ctx.moveTo(ox, oy + inner * fy);
          ctx.lineTo(ox + inner, oy + inner * fy);
          ctx.stroke();
        }
        ctx.lineWidth = 9;
        const cw = inner / 3, ch = inner / 4;
        for (let cx = 0; cx < 3; cx++)
          for (let cy = 0; cy < 4; cy++) {
            if ((cx + cy) % 2) continue;
            ctx.strokeRect(ox + cx * cw + cw * 0.24, oy + cy * ch + ch * 0.24, cw * 0.52, ch * 0.52);
          }
      }
      ctx.restore();
    };
    drawLattice(a, "#3d2514", "rgba(20,12,6,0.6)");
    drawLattice(e, "#000000", "#000000");
    const map = new THREE.CanvasTexture(albedo);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const emissiveMap = new THREE.CanvasTexture(emissive);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.anisotropy = 8;
    return { map, emissiveMap };
  };
  // Ribbed paper lantern: vertical ribs and dark lacquer caps, with a matching
  // emissive map so the ribs stay visible when the lantern glows at night.
  const makeLanternTexture = () => {
    const size = 128;
    const albedo = document.createElement("canvas");
    const emissive = document.createElement("canvas");
    albedo.width = albedo.height = emissive.width = emissive.height = size;
    const a = albedo.getContext("2d")!;
    const e = emissive.getContext("2d")!;
    const body = a.createLinearGradient(0, 0, 0, size);
    body.addColorStop(0, "#8f3a20");
    body.addColorStop(0.28, "#c25a30");
    body.addColorStop(0.5, "#d06a3a");
    body.addColorStop(0.72, "#b44e2a");
    body.addColorStop(1, "#7d3019");
    a.fillStyle = body;
    a.fillRect(0, 0, size, size);
    const glow = e.createLinearGradient(0, 0, 0, size);
    glow.addColorStop(0, "#5a240f");
    glow.addColorStop(0.35, "#ffb463");
    glow.addColorStop(0.5, "#ffd08a");
    glow.addColorStop(0.65, "#ffa552");
    glow.addColorStop(1, "#4a1d0c");
    e.fillStyle = glow;
    e.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += 16) {
      a.strokeStyle = "rgba(60,22,10,0.55)";
      a.lineWidth = 2;
      a.beginPath();
      a.moveTo(x + 1, 0);
      a.lineTo(x + 1, size);
      a.stroke();
      e.strokeStyle = "rgba(40,16,6,0.6)";
      e.lineWidth = 2;
      e.beginPath();
      e.moveTo(x + 1, 0);
      e.lineTo(x + 1, size);
      e.stroke();
    }
    for (const ctx of [a, e]) {
      ctx.fillStyle = ctx === a ? "#2c1a10" : "#120804";
      ctx.fillRect(0, 0, size, 13);
      ctx.fillRect(0, size - 13, size, 13);
    }
    const map = new THREE.CanvasTexture(albedo);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const emissiveMap = new THREE.CanvasTexture(emissive);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.anisotropy = 4;
    return { map, emissiveMap };
  };
  // Striped cloth awning for street stalls (two stripes per tile, so UV 0..6
  // across a 3 m stall gives twelve stripes).
  const makeAwningTexture = (stripeA: string, stripeB: string) => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = stripeA;
    g.fillRect(0, 0, 64, 128);
    g.fillStyle = stripeB;
    g.fillRect(64, 0, 64, 128);
    g.strokeStyle = "rgba(0,0,0,0.12)";
    g.lineWidth = 2;
    for (let y = 0; y < 128; y += 16) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(128, y);
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  };
  // Horizontal lacquer shop plaque (匾额): gold characters on dark wood.
  const makePlaqueTexture = (text: string, bg = "#2a1a12", fg = "#d9b05c") => {
    const c = document.createElement("canvas");
    c.width = 384;
    c.height = 128;
    const g = c.getContext("2d")!;
    const bgGrad = g.createLinearGradient(0, 0, 0, 128);
    bgGrad.addColorStop(0, bg);
    bgGrad.addColorStop(1, "#120a06");
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, 384, 128);
    g.strokeStyle = fg;
    g.lineWidth = 5;
    g.strokeRect(9, 9, 366, 110);
    g.lineWidth = 2;
    g.strokeRect(17, 17, 350, 94);
    g.fillStyle = fg;
    const size = text.length > 3 ? 58 : 72;
    g.font = `700 ${size}px 'Songti SC','SimSun','Noto Serif CJK SC',serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const chars = [...text];
    const step = Math.min(size + 8, 330 / chars.length);
    const start = 192 - (step * (chars.length - 1)) / 2;
    chars.forEach((ch, i) => g.fillText(ch, start + i * step, 66));
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  };
  const awnings = [
    makeAwningTexture("#b5442f", "#e8d9b8"),
    makeAwningTexture("#33586b", "#e4dcc6"),
    makeAwningTexture("#b0842f", "#efe2c4"),
  ];
  const doorTexture = makeDoorTexture();
  const lanternSet = makeLanternTexture();
  const latticeA = makeLatticeWindow(false);
  const latticeB = makeLatticeWindow(true);
  const materials: any = {
    wall: plasterMaterial("#eae4d6"),
    warmWall: plasterMaterial("#ddd3bd"),
    whiteWall: plasterMaterial("#f4efdf"),
    roof: new THREE.MeshStandardMaterial(roofParams),
    // Merged footprint roofs carry per-building tint in vertex colours.
    roofFootprint: new THREE.MeshStandardMaterial({ ...roofParams, vertexColors: true }),
    // Dark tile coping / ridge trim used on saddle-wall crests.
    roofTrim: new THREE.MeshStandardMaterial({ color: "#2f393f", roughness: 0.82 }),
    ridge: new THREE.MeshStandardMaterial({ color: "#333d43", roughness: 0.82 }),
    timber: new THREE.MeshStandardMaterial({
      color: "#f2e8d8",
      map: woodSet.map,
      normalMap: woodSet.normalMap,
      roughnessMap: woodSet.roughnessMap,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 1,
    }),
    door: new THREE.MeshStandardMaterial({
      color: "#ffffff",
      map: doorTexture,
      normalMap: woodSet.normalMap,
      roughnessMap: woodSet.roughnessMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.92,
    }),
    shopfront: new THREE.MeshStandardMaterial({
      color: "#96744e",
      map: woodSet.map,
      normalMap: woodSet.normalMap,
      roughnessMap: woodSet.roughnessMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 1,
    }),
    trim: new THREE.MeshStandardMaterial({
      color: "#b4ad9c",
      map: stoneSet.map,
      normalMap: stoneSet.normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: 0.95,
    }),
    ground: new THREE.MeshStandardMaterial({
      color: "#b6b09f",
      map: groundSet.map,
      normalMap: groundSet.normalMap,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 1,
    }),
    base: new THREE.MeshStandardMaterial({
      color: "#b3ab98",
      map: baseSet.map,
      normalMap: baseSet.normalMap,
      roughness: 0.95,
    }),
    pavement: pavingMaterial("#cfd2cb"),
    mainStreet: pavingMaterial("#ddd8cb"),
    courtyard: new THREE.MeshStandardMaterial({
      color: "#c9c5b8",
      map: courtSet.map,
      normalMap: courtSet.normalMap,
      roughness: 0.96,
    }),
    garden: new THREE.MeshStandardMaterial({
      color: "#eef1e4",
      map: grassSet.map,
      normalMap: grassSet.normalMap,
      roughnessMap: grassSet.roughnessMap,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 1,
    }),
    trunk: new THREE.MeshStandardMaterial({
      color: "#d9cfbc",
      map: pbr.bark.map,
      roughness: 0.95,
    }),
    leaf1: leafMaterial("#a8bf8d"),
    leaf2: leafMaterial("#92ab7a"),
    leaf3: leafMaterial("#b6ca9c"),
    leaf4: leafMaterial("#9cb685"),
    leafCard1: leafCardMaterial("#b3c998"),
    leafCard2: leafCardMaterial("#9db684"),
    leafCard3: leafCardMaterial("#c0d3a6"),
    leafCard4: leafCardMaterial("#a8c08f"),
    water: new THREE.MeshStandardMaterial({
      color: "#2a4d48",
      roughness: 0.05,
      metalness: 0,
      envMapIntensity: 1.8,
    }),
    lacquer: new THREE.MeshStandardMaterial({
      color: "#8a3226",
      roughness: 0.58,
    }),
    cloth1: new THREE.MeshStandardMaterial({ color: "#3d5a6c", roughness: 0.9 }),
    cloth2: new THREE.MeshStandardMaterial({ color: "#7c3b2c", roughness: 0.9 }),
    cloth3: new THREE.MeshStandardMaterial({ color: "#d6cbb4", roughness: 0.9 }),
    cloth4: new THREE.MeshStandardMaterial({ color: "#4d5a3c", roughness: 0.9 }),
    cloth5: new THREE.MeshStandardMaterial({ color: "#9a7a3a", roughness: 0.9 }),
    skin: new THREE.MeshStandardMaterial({ color: "#d6ab88", roughness: 0.85 }),
    hair: new THREE.MeshStandardMaterial({ color: "#241b16", roughness: 0.9 }),
    goods1: new THREE.MeshStandardMaterial({ color: "#c9893a", roughness: 0.8 }),
    goods2: new THREE.MeshStandardMaterial({ color: "#a93a2b", roughness: 0.8 }),
    goods3: new THREE.MeshStandardMaterial({ color: "#6f8f3f", roughness: 0.8 }),
    goods4: new THREE.MeshStandardMaterial({ color: "#e2d3b4", roughness: 0.8 }),
    flower1: new THREE.MeshStandardMaterial({ color: "#d8574a", roughness: 0.75 }),
    flower2: new THREE.MeshStandardMaterial({ color: "#e8c34a", roughness: 0.75 }),
    flower3: new THREE.MeshStandardMaterial({ color: "#e6a0bd", roughness: 0.75 }),
    flower4: new THREE.MeshStandardMaterial({ color: "#ece4d0", roughness: 0.75 }),
    lotus: new THREE.MeshStandardMaterial({
      color: "#4c7a48",
      roughness: 0.8,
      side: THREE.DoubleSide,
    }),
    lotusFlower: new THREE.MeshStandardMaterial({ color: "#e6a2b6", roughness: 0.75 }),
    reed: new THREE.MeshStandardMaterial({ color: "#7c8f52", roughness: 0.9 }),
    bamboo: new THREE.MeshStandardMaterial({ color: "#78974e", roughness: 0.85 }),
    awning1: new THREE.MeshStandardMaterial({
      map: awnings[0],
      side: THREE.DoubleSide,
      roughness: 0.92,
    }),
    awning2: new THREE.MeshStandardMaterial({
      map: awnings[1],
      side: THREE.DoubleSide,
      roughness: 0.92,
    }),
    awning3: new THREE.MeshStandardMaterial({
      map: awnings[2],
      side: THREE.DoubleSide,
      roughness: 0.92,
    }),
    lantern: new THREE.MeshStandardMaterial({
      color: "#ffffff",
      map: lanternSet.map,
      emissive: "#ffffff",
      emissiveMap: lanternSet.emissiveMap,
      emissiveIntensity: 0.15,
      roughness: 0.72,
    }),
    windowA: new THREE.MeshStandardMaterial({
      color: "#ffffff",
      map: latticeA.map,
      emissiveMap: latticeA.emissiveMap,
      emissive: "#ffffff",
      emissiveIntensity: 0.06,
      roughness: 0.55,
    }),
    windowB: new THREE.MeshStandardMaterial({
      color: "#ffffff",
      map: latticeB.map,
      emissiveMap: latticeB.emissiveMap,
      emissive: "#ffffff",
      emissiveIntensity: 0.06,
      roughness: 0.55,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: "#b89757",
      roughness: 0.45,
      metalness: 0.55,
    }),
    pot: new THREE.MeshStandardMaterial({
      color: "#8d6f58",
      roughness: 0.9,
    }),
  };
  materials.lantern.userData.nightGlow = true;
  materials.lantern.userData.nightGlowScale = 0.72;
  materials.windowA.userData.nightGlow = true;
  materials.windowA.userData.nightGlowScale = 0.58;
  materials.windowB.userData.nightGlow = true;
  materials.windowB.userData.nightGlowScale = 0.58;
  // Shop plaques (匾额) hung above Nanhou Street shop doors.
  const plaqueSpecs = [
    "聚春园",
    "同利肉燕",
    "永和鱼丸",
    "茉莉花茶",
    "油纸伞",
    "寿山石",
    "牛角梳",
    "福州漆器",
    "闽都茶庄",
    "榕城书坊",
  ];
  const plaqueMats = plaqueSpecs.map((text) => {
    const map = makePlaqueTexture(text);
    return new THREE.MeshStandardMaterial({
      map,
      roughness: 0.55,
      emissive: new THREE.Color("#ffd9a0"),
      emissiveMap: map,
      emissiveIntensity: 0.03,
    });
  });
  const plaqueGeo = new THREE.PlaneGeometry(1.5, 0.5);
  let plaqueIndex = 0;
  // Archway name board, readable from both ends of the street.
  const archMap = makePlaqueTexture("南后街", "#1b2a44", "#e0b866");
  const archMat = new THREE.MeshStandardMaterial({
    map: archMap,
    roughness: 0.5,
    emissive: new THREE.Color("#ffd9a0"),
    emissiveMap: archMap,
    emissiveIntensity: 0.03,
  });
  const archGeo = new THREE.PlaneGeometry(2.7, 0.9);
  const { add, finish } = createBatches(group, materials);
  const rng = random(1966);
  const roadFeatures = (map.features || []).filter(
    (f) =>
      f.geometry?.type === "LineString" ||
      f.geometry?.type === "MultiLineString",
  );
  const roads = roadFeatures.flatMap((f, fi) => {
    const paths =
      f.geometry.type === "LineString"
        ? [f.geometry.coordinates]
        : f.geometry.coordinates;
    return paths.map((coords, pi) => {
      const name = f.properties?.name || f.properties?.["name:zh"] || "";
      const type = f.properties?.highway || f.properties?.type || "";
      const main = /南后街/.test(name);
      const perimeter = /杨桥|通湖|澳门|道山|白马|八一七/.test(name);
      const streetWidth = main
        ? 16
        : type === "primary"
          ? 23
          : type === "secondary"
            ? 20
            : perimeter
              ? 15
              : type === "tertiary"
                ? 11
                : ["footway", "steps", "path"].includes(type)
                  ? 3.2
                  : 7.8;
      return {
        id: f.id || `road-${fi}-${pi}`,
        name,
        main,
        width: Number(f.properties?.width) || streetWidth,
        type,
        path: coords.map((c) => {
          const p = project(c[0], c[1]);
          return [p.x, p.z];
        }),
      };
    });
  });

  // Useful fallback for a missing data file, kept distinct from measured data.
  if (!roads.length) {
    roads.push({
      id: "nanhou",
      name: "南后街",
      main: true,
      width: 16,
      path: [
        [18, -390],
        [-5, 370],
      ],
    });
    ["衣锦坊", "文儒坊", "光禄坊"].forEach((name, i) =>
      roads.push({
        id: `west-${i}`,
        name,
        width: 8,
        path: [
          [-305, -225 + i * 216],
          [10, -240 + i * 216],
        ],
      }),
    );
    ["杨桥巷", "郎官巷", "塔巷", "黄巷", "安民巷", "宫巷", "吉庇巷"].forEach(
      (name, i) =>
        roads.push({
          id: `east-${i}`,
          name,
          width: 8,
          path: [
            [15 - i * 3, -340 + i * 113],
            [300, -333 + i * 113],
          ],
        }),
    );
  }
  const boundaryFeature =
    (map.features || []).find(
      (f) =>
        f.geometry?.type === "Polygon" &&
        (f.properties?.kind === "display-boundary" ||
          f.properties?.kind === "display_boundary"),
    ) ||
    (map.features || []).find(
      (f) =>
        f.geometry?.type === "Polygon" &&
        (f.properties?.kind === "boundary" ||
          f.properties?.type === "boundary" ||
          /核心区|范围|boundary/.test(f.properties?.name || "")),
    );
  let polygon = boundaryFeature?.geometry.coordinates[0].map((c) => {
    const p = project(c[0], c[1]);
    return [p.x, p.z];
  });
  const roadXs = roads.flatMap((r) => r.path.map((p) => p[0])),
    roadZs = roads.flatMap((r) => r.path.map((p) => p[1]));
  const displayBounds = map.metadata?.displayBounds || map.bbox;
  if (displayBounds) {
    const nw = project(displayBounds[0], displayBounds[3]),
      se = project(displayBounds[2], displayBounds[1]);
    polygon = [
      [nw.x, nw.z],
      [se.x, nw.z],
      [se.x, se.z],
      [nw.x, se.z],
    ];
  }
  const bounds = polygon
    ? {
        minX: Math.min(...polygon.map((p) => p[0])),
        maxX: Math.max(...polygon.map((p) => p[0])),
        minZ: Math.min(...polygon.map((p) => p[1])),
        maxZ: Math.max(...polygon.map((p) => p[1])),
      }
    : {
        minX: Math.max(-500, Math.min(...roadXs) - 16),
        maxX: Math.min(500, Math.max(...roadXs) + 16),
        minZ: Math.max(-600, Math.min(...roadZs) - 16),
        maxZ: Math.min(600, Math.max(...roadZs) + 16),
      };
  polygon ||= [
    [bounds.minX, bounds.minZ],
    [bounds.maxX, bounds.minZ],
    [bounds.maxX, bounds.maxZ],
    [bounds.minX, bounds.maxZ],
  ];
  const cx = (bounds.minX + bounds.maxX) / 2,
    cz = (bounds.minZ + bounds.maxZ) / 2;
  const width = bounds.maxX - bounds.minX + 34,
    depth = bounds.maxZ - bounds.minZ + 34;
  const baseGeo = new THREE.ExtrudeGeometry(roundRect(width, depth, 9), {
    depth: 10,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 1.8,
    bevelThickness: 1.5,
    curveSegments: 8,
  });
  baseGeo.rotateX(-Math.PI / 2);
  const base = new THREE.Mesh(baseGeo, materials.base);
  base.position.set(cx, -11.7, cz);
  base.receiveShadow = true;
  group.add(base);
  const topGeo = new THREE.ShapeGeometry(roundRect(width - 3, depth - 3, 8));
  topGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(topGeo, materials.ground);
  ground.position.set(cx, 0.02, cz);
  ground.receiveShadow = true;
  group.add(ground);
  // A fine border gives the model a tangible architectural-maquette edge.
  add("box", "trim", cx, -0.3, bounds.minZ - 12, width - 16, 0.6, 0.7);
  add("box", "trim", cx, -0.3, bounds.maxZ + 12, width - 16, 0.6, 0.7);
  add("box", "trim", bounds.minX - 12, -0.3, cz, 0.7, 0.6, depth - 16);
  add("box", "trim", bounds.maxX + 12, -0.3, cz, 0.7, 0.6, depth - 16);
  for (const road of roads) {
    roadRibbon(road.path, road.width + 2.5, 0.06, materials.trim, group);
    roadRibbon(
      road.path,
      road.width,
      0.1,
      road.main ? materials.mainStreet : materials.pavement,
      group,
    );
    if (road.main)
      roadRibbon(road.path, 1.1, 0.115, materials.courtyard, group);
  }
  // Merge all street segments sharing a material into a handful of draw calls.
  for (const material of [
    materials.trim,
    materials.mainStreet,
    materials.pavement,
    materials.courtyard,
  ]) {
    const ribbons = group.children.filter(
      (child) => child.name === "road-ribbon" && child.material === material,
    );
    if (ribbons.length < 2) continue;
    const geometry = mergeGeometries(ribbons.map((mesh) => mesh.geometry));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    group.add(mesh);
    ribbons.forEach((ribbon) => {
      group.remove(ribbon);
      ribbon.geometry.dispose();
    });
  }
  const landscapePolygons = [];
  for (const feature of (map.features || []).filter(
    (f) =>
      ["water", "park"].includes(f.properties?.kind) &&
      f.geometry?.type === "Polygon",
  )) {
    const projectedRings = feature.geometry.coordinates.map((ring) =>
      ring.map((c) => {
        const p = project(c[0], c[1]);
        return [p.x, p.z];
      }),
    );
    const makePath = (ring) => {
      const path = new THREE.Shape();
      ring.forEach((p, i) =>
        i ? path.lineTo(p[0], -p[1]) : path.moveTo(p[0], -p[1]),
      );
      return path;
    };
    const shape = makePath(projectedRings[0]);
    shape.holes = projectedRings.slice(1).map(makePath);
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(
      geo,
      feature.properties.kind === "water" ? materials.water : materials.garden,
    );
    mesh.position.y = 0.145;
    mesh.receiveShadow = true;
    group.add(mesh);
    landscapePolygons.push({
      kind: feature.properties.kind,
      ring: projectedRings[0],
    });
  }
  onProgress(0.35);
  const places = Array.isArray(placesData)
    ? placesData
    : placesData.places || [];
  const points = places
    .map((p, index) => {
      const lng = Number(p.lng ?? p.lon ?? p.longitude ?? p.coordinates?.[0]);
      const lat = Number(p.lat ?? p.latitude ?? p.coordinates?.[1]);
      const position = project(lng, lat);
      return { ...p, id: p.id || `place-${index}`, ...position, y: p.y || 18 };
    })
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.z));

  const tree = (x, z, size = 5, banyan = false) => {
    const h = size * (banyan ? 1.75 : 1.5);
    add("trunk", "trunk", x, h / 2, z, size * 0.12, h, size * 0.12);
    if (banyan)
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + 0.3;
        add(
          "trunk",
          "trunk",
          x + Math.cos(a) * size * 0.36,
          h * 0.42,
          z + Math.sin(a) * size * 0.36,
          size * 0.035,
          h * 0.84,
          size * 0.035,
        );
      }
    for (let k = 0; k < (banyan ? 7 : 4); k++) {
      const a = k * 2.399,
        reach = size * (k ? 0.44 : 0),
        scale = size * (0.65 + rng() * 0.15);
      const cx = x + Math.cos(a) * reach,
        cy = h + (k ? rng() * size * 0.45 : size * 0.35),
        cz = z + Math.sin(a) * reach;
      add(
        "leaf",
        `leaf${1 + Math.floor(rng() * 4)}`,
        cx,
        cy,
        cz,
        scale,
        scale * 0.76,
        scale,
        rng() * 6,
      );
      // Leaf cards break up the smooth puff silhouette into individual leaves.
      for (let c = 0; c < 4; c++) {
        const cs = scale * (0.42 + rng() * 0.25);
        add(
          "leafCard",
          `leafCard${1 + Math.floor(rng() * 4)}`,
          cx + (rng() - 0.5) * scale * 0.8,
          cy + (rng() - 0.5) * scale * 0.5,
          cz + (rng() - 0.5) * scale * 0.8,
          cs,
          cs * 0.85,
          cs,
          rng() * 6,
        );
      }
    }
  };

  const bamboo = (x, z, count = 7, scale = 1) => {
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2,
        r = rng() * 1.1;
      const px = x + Math.cos(a) * r,
        pz = z + Math.sin(a) * r;
      const h = (4.4 + rng() * 2.4) * scale;
      add("trunk", "bamboo", px, 0.15 + h / 2, pz, 0.085 * scale, h, 0.085 * scale, rng() * 6);
      for (let k = 0; k < 2; k++) {
        const cs = (0.65 + rng() * 0.5) * scale;
        add(
          "leafCard",
          `leafCard${1 + Math.floor(rng() * 4)}`,
          px + (rng() - 0.5) * 0.8,
          0.15 + h * (0.72 + rng() * 0.3),
          pz + (rng() - 0.5) * 0.8,
          cs,
          cs * 0.9,
          cs,
          rng() * 6,
        );
      }
    }
  };

  const flowers = (x, z, radius = 1.2, count = 8) => {
    const mats = ["flower1", "flower2", "flower3", "flower4"];
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2,
        r = Math.sqrt(rng()) * radius;
      const px = x + Math.cos(a) * r,
        pz = z + Math.sin(a) * r;
      add(
        "leaf",
        `leaf${1 + Math.floor(rng() * 4)}`,
        px,
        0.36,
        pz,
        0.42 + rng() * 0.2,
        0.3,
        0.42 + rng() * 0.2,
        rng() * 6,
      );
      add(
        "sphere",
        mats[Math.floor(rng() * mats.length)],
        px,
        0.55 + rng() * 0.18,
        pz,
        0.14 + rng() * 0.08,
        0.12,
        0.14 + rng() * 0.08,
      );
    }
  };

  const well = (x, z) => {
    add("pot", "trim", x, 0.36, z, 2.1, 1.15, 2.1);
    add("disc", "water", x, 0.7, z, 0.62, 0.03, 0.62);
    for (const side of [-1, 1])
      add("box", "timber", x + side * 0.95, 1.0, z, 0.14, 2.0, 0.14);
    add("box", "timber", x, 1.95, z, 2.15, 0.14, 0.16);
    add("roof", "roof", x, 2.35, z, 2.9, 0.55, 1.5);
    add("box", "ridge", x, 2.93, z, 2.8, 0.14, 0.2);
    add("pot", "pot", x + 0.24, 0.92, z, 0.9, 0.6, 0.9);
  };

  const house = (x, z, w, d, height, angle = 0, special = false) => {
    const wallMaterial = special
      ? "whiteWall"
      : rng() < 0.18
        ? "warmWall"
        : "wall";
    const local = (dx, dz) => [
      x + Math.cos(angle) * dx + Math.sin(angle) * dz,
      z - Math.sin(angle) * dx + Math.cos(angle) * dz,
    ];
    add("box", "trim", x, 0.8, z, w + 0.4, 1.6, d + 0.4, angle);
    add("box", wallMaterial, x, height / 2 + 0.8, z, w, height, d, angle);
    const rh = Math.min(5.8, d * 0.29);
    add("roof", "roof", x, height + 0.8, z, w + 1.7, rh, d + 1.7, angle);
    add("box", "ridge", x, height + rh + 0.92, z, w + 1.55, 0.34, 0.4, angle);
    // Upturned ridge ends (翘角) on both gables.
    for (const side of [-1, 1]) {
      const [hx, hz] = local(side * ((w + 1.55) / 2), 0);
      add(
        "ridgeEnd",
        "ridge",
        hx,
        height + rh + 0.8,
        hz,
        0.95,
        0.85,
        2.2,
        angle + (side < 0 ? Math.PI : 0),
      );
    }
    const saddleGeo = rng() < 0.42 ? "saddleB" : "saddle";
    const saddleCapGeo = saddleGeo === "saddleB" ? "saddleCapB" : "saddleCap";
    for (const side of [-1, 1]) {
      const [sx, sz] = local(side * w * 0.49, 0);
      add(
        saddleGeo,
        wallMaterial,
        sx,
        height + 0.5,
        sz,
        14,
        rh * 1.78,
        d + 0.7,
        angle,
      );
      add(
        saddleCapGeo,
        "roofTrim",
        sx,
        height + 0.5,
        sz,
        14,
        rh * 1.78,
        d + 0.7,
        angle,
      );
      const [ex, ez] = local(0, side * (d / 2 + 0.08));
      add("box", "timber", ex, height * 0.82, ez, w * 0.94, 0.32, 0.22, angle);
      for (let j = -1; j <= 1; j++) {
        const [wx, wz] = local(j * w * 0.26, side * (d / 2 + 0.11));
        const dw = Math.min(1.9, w * 0.12),
          dh = height * 0.34;
        add("box", "door", wx, height * 0.44, wz, dw, dh, 0.14, angle);
        // stone lintel above and a threshold slab below each door
        add(
          "box",
          "trim",
          wx,
          height * 0.44 + dh / 2 + 0.13,
          wz,
          dw + 0.44,
          0.24,
          0.3,
          angle,
        );
        add(
          "box",
          "trim",
          wx,
          height * 0.44 - dh / 2 - 0.06,
          wz,
          dw + 0.3,
          0.16,
          0.34,
          angle,
        );
      }
    }
  };

  const courtyard = (x, z, w, d, special = false) => {
    const h = special ? 13.8 + rng() * 3 : 9.2 + rng() * 4.6;
    add("box", "courtyard", x, 0.2, z, w, 0.3, d);
    house(x, z - d * 0.31, w * 0.89, d * 0.26, h, 0, special);
    house(
      x - w * 0.365,
      z + d * 0.035,
      d * 0.42,
      w * 0.22,
      h * 0.79,
      Math.PI / 2,
      special,
    );
    house(
      x + w * 0.365,
      z + d * 0.035,
      d * 0.42,
      w * 0.22,
      h * 0.79,
      Math.PI / 2,
      special,
    );
    house(x, z + d * 0.36, w * 0.75, d * 0.2, h * 0.78, 0, special);
    for (const side of [-1, 1]) {
      add(
        "box",
        "whiteWall",
        x + (side * w) / 2,
        h * 0.21,
        z,
        0.7,
        h * 0.42,
        d,
      );
      add(
        "box",
        "ridge",
        x + (side * w) / 2,
        h * 0.42 + 0.15,
        z,
        1,
        0.3,
        d + 0.5,
      );
      add(
        "box",
        "whiteWall",
        x + side * w * 0.38,
        h * 0.21,
        z + d / 2,
        w * 0.25,
        h * 0.42,
        0.7,
      );
    }
    const gardenSide = rng() < 0.5 ? -1 : 1;
    if (rng() > 0.35 || special) {
      const tx = x + gardenSide * w * 0.13,
        tz = z + d * 0.03;
      add("box", "garden", tx, 0.38, tz, w * 0.17, 0.35, d * 0.16);
      tree(tx, tz, special ? 4.3 : 2.8 + rng() * 1.3);
      flowers(tx, tz, Math.min(1.8, w * 0.06), 7);
      if (rng() < 0.5) bamboo(tx - gardenSide * 2.2, tz + d * 0.07, 6);
    }
    if (rng() < 0.4) well(x - gardenSide * w * 0.17, z + d * 0.09);
    // Front gatehouse (门楼): piers, a timber double gate, lanterns and a tiled
    // roof close the gap between the two front wall segments.
    const frontZ = z + d / 2;
    const gateW = Math.min(5.4, w * 0.22);
    const gateH = h * 0.44;
    const gateDoorH = Math.min(3.4, gateH * 0.82);
    const fillW = Math.max(0, w * 0.255 - gateW / 2);
    for (const side of [-1, 1]) {
      if (fillW > 0.2)
        add(
          "box",
          "whiteWall",
          x + side * (gateW / 2 + fillW / 2),
          h * 0.21,
          frontZ,
          fillW + 0.06,
          h * 0.42,
          0.7,
        );
      add("box", "whiteWall", x + (side * gateW) / 2, gateH / 2, frontZ, 0.9, gateH, 1.0);
      add("box", "roofTrim", x + (side * gateW) / 2, gateH + 0.14, frontZ, 1.1, 0.26, 1.2);
      add(
        "sphere",
        "lantern",
        x + side * (gateW / 2 - 0.75),
        gateH * 0.66,
        frontZ + 0.62,
        0.4,
        0.5,
        0.4,
      );
      add(
        "box",
        "timber",
        x + side * (gateW / 2 - 0.75),
        gateH * 0.66 + 0.42,
        frontZ + 0.62,
        0.05,
        0.3,
        0.05,
      );
    }
    add("box", "door", x, gateDoorH / 2, frontZ, gateW - 1.6, gateDoorH, 0.2);
    add("box", "trim", x, gateDoorH + 0.14, frontZ, gateW - 0.6, 0.28, 0.36);
    add("box", "trim", x, 0.16, frontZ + 0.24, gateW - 0.8, 0.2, 0.9);
    add("roof", "roof", x, gateH + 0.5, frontZ, gateW + 1.8, 1.3, 2.8);
    add("box", "ridge", x, gateH + 0.5 + 1.36, frontZ, gateW + 1.7, 0.24, 0.3);
    for (const side of [-1, 1])
      add(
        "ridgeEnd",
        "ridge",
        x + (side * (gateW + 1.7)) / 2,
        gateH + 0.5 + 1.22,
        frontZ,
        0.5,
        0.5,
        1.5,
        side < 0 ? Math.PI : 0,
      );
    if (special) {
      add(
        "box",
        "gold",
        x,
        gateDoorH + 0.62,
        frontZ + 0.22,
        Math.min(2.4, gateW * 0.5),
        0.86,
        0.12,
      );
    }
  };

  const blocked = (x, z, w, d, margin = 0.5) => {
    if (
      ![
        [x - w / 2, z - d / 2],
        [x + w / 2, z - d / 2],
        [x + w / 2, z + d / 2],
        [x - w / 2, z + d / 2],
      ].every((p) => inPolygon(p[0], p[1], polygon))
    )
      return true;
    // Keep water bodies and park lawns clear for the landscape features.
    if (
      landscapePolygons.some(
        (p) =>
          inPolygon(x, z, p.ring) ||
          inPolygon(x - w / 2, z - d / 2, p.ring) ||
          inPolygon(x + w / 2, z - d / 2, p.ring) ||
          inPolygon(x + w / 2, z + d / 2, p.ring) ||
          inPolygon(x - w / 2, z + d / 2, p.ring),
      )
    )
      return true;
    return roads.some((r) =>
      r.path.some(
        (b, i) =>
          i &&
          segmentHitsBox(
            r.path[i - 1],
            b,
            x - w / 2 - r.width / 2 - margin,
            x + w / 2 + r.width / 2 + margin,
            z - d / 2 - r.width / 2 - margin,
            z + d / 2 + r.width / 2 + margin,
          ),
      ),
    );
  };
  const occupied = [];
  const overlaps = (x, z, w, d) =>
    occupied.some(
      (p) =>
        Math.abs(x - p.x) < (w + p.w) / 2 + 1.5 &&
        Math.abs(z - p.z) < (d + p.d) / 2 + 1.5,
    );

  const buildingFeatures = (map.features || []).filter(
    (f) =>
      ["Polygon", "MultiPolygon"].includes(f.geometry?.type) &&
      (f.properties?.building ||
        f.properties?.kind === "building" ||
        f.properties?.type === "building"),
  );
  if (buildingFeatures.length > 12) {
    const wallVertices = [],
      wallColors = [],
      wallUvs = [],
      roofVertices = [],
      roofUvs = [],
      roofColors = [];
    const white = new THREE.Color();
    // Wall edges are split into three height bands: an algae-darkened plinth
    // band, the plaster field and a grimy band under the eaves. Vertex colours
    // carry the weathering gradient, so it costs no extra texture or draw call.
    const appendWallEdge = (
      pa: number[],
      pb: number[],
      ya: number,
      yb: number,
      uL: number,
      color: THREE.Color,
    ) => {
      const rows = [0, 0.14, 0.84, 1];
      const shades = [
        [0.73, 0.77, 0.72],
        [0.9, 0.915, 0.89],
        [0.87, 0.875, 0.86],
        [0.78, 0.785, 0.78],
      ];
      const yAt = (y: number, t: number) => 0.25 + (y - 0.25) * t;
      for (let i = 0; i < rows.length - 1; i++) {
        const t0 = rows[i], t1 = rows[i + 1];
        const s0 = shades[i], s1 = shades[i + 1];
        const ay0 = yAt(ya, t0), ay1 = yAt(ya, t1);
        const by0 = yAt(yb, t0), by1 = yAt(yb, t1);
        const v0a = ay0 / 2.6, v1a = ay1 / 2.6;
        const v0b = by0 / 2.6, v1b = by1 / 2.6;
        wallVertices.push(
          pa[0], ay0, pa[1], pb[0], by0, pb[1], pb[0], by1, pb[1],
          pa[0], ay0, pa[1], pb[0], by1, pb[1], pa[0], ay1, pa[1],
        );
        wallUvs.push(0, v0a, uL, v0b, uL, v1b, 0, v0a, uL, v1b, 0, v1a);
        for (let k = 0; k < 6; k++) {
          const s = k === 2 || k === 4 ? s1 : s0;
          wallColors.push(color.r * s[0], color.g * s[1], color.b * s[2]);
        }
      }
    };
    for (const feature of buildingFeatures) {
      const polygons =
        feature.geometry.type === "Polygon"
          ? [feature.geometry.coordinates]
          : feature.geometry.coordinates;
      for (const ringsLng of polygons) {
        const rings = ringsLng
          .map((ring) =>
            ring.slice(0, -1).map((c) => {
              const p = project(c[0], c[1]);
              return [p.x, p.z];
            }),
          )
          .filter((r) => r.length >= 3);
        if (!rings.length) continue;
        const ring = rings[0];
        const centerX = ring.reduce((sum, p) => sum + p[0], 0) / ring.length,
          centerZ = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
        if (
          centerX < bounds.minX ||
          centerX > bounds.maxX ||
          centerZ < bounds.minZ ||
          centerZ > bounds.maxZ
        )
          continue;
        let longest = 0,
          ux = 1,
          uz = 0;
        for (let i = 0; i < ring.length; i++) {
          const p = ring[i],
            q = ring[(i + 1) % ring.length],
            dx = q[0] - p[0],
            dz = q[1] - p[1],
            len = Math.hypot(dx, dz);
          if (len > longest) {
            longest = len;
            ux = dx / len;
            uz = dz / len;
          }
        }
        let vx = -uz,
          vz = ux;
        let localRings = rings.map((r) =>
          r.map((p) => [p[0] * ux + p[1] * uz, p[0] * vx + p[1] * vz]),
        );
        let allLocal = localRings.flat(),
          minU = Math.min(...allLocal.map((p) => p[0])),
          maxU = Math.max(...allLocal.map((p) => p[0])),
          minV = Math.min(...allLocal.map((p) => p[1])),
          maxV = Math.max(...allLocal.map((p) => p[1]));
        if (maxU - minU < maxV - minV) {
          const oldUx = ux,
            oldUz = uz;
          ux = vx;
          uz = vz;
          vx = -oldUx;
          vz = -oldUz;
          localRings = rings.map((r) =>
            r.map((p) => [p[0] * ux + p[1] * uz, p[0] * vx + p[1] * vz]),
          );
          allLocal = localRings.flat();
          minU = Math.min(...allLocal.map((p) => p[0]));
          maxU = Math.max(...allLocal.map((p) => p[0]));
          minV = Math.min(...allLocal.map((p) => p[1]));
          maxV = Math.max(...allLocal.map((p) => p[1]));
        }
        const bw = maxU - minU,
          bd = maxV - minV;
        if (bw < 1.5 || bd < 1.5) continue;
        const midV = (minV + maxV) / 2,
          midU = (minU + maxU) / 2;
        const named = Boolean(feature.properties?.name);
        const levels = Number(feature.properties?.["building:levels"]) || 1;
        const h = THREE.MathUtils.clamp(
          Number(feature.properties?.height) ||
            9.5 + Math.min(levels, 4) * 2 + rng() * 3,
          8,
          23,
        );
        const rh = Math.min(5.8, bd * 0.28);
        // Concave 举折 roof profile: flatter at the eaves, steeper toward the ridge.
        const roofY = (v) => {
          const s = Math.max(0, 1 - Math.abs(v - midV) / (bd / 2));
          return h + 0.2 + Math.pow(s, 1.32) * rh;
        };
        const saddleB = rng() < 0.42;
        const world = (u, v) => [u * ux + v * vx, u * uz + v * vz];
        const tone = rng();
        white.set(
          named
            ? "#efe7d3"
            : tone < 0.18
              ? "#cfc6b2"
              : tone < 0.32
                ? "#ded3ba"
                : tone < 0.44
                  ? "#d8d4c9"
                  : tone < 0.58
                    ? "#e6dcc5"
                    : "#ebe3d0",
        );
        // Per-building roof tone: blue-grey clay, sun-bleached warm grey or mossy.
        const roofTone = rng();
        const roofTint = new THREE.Color();
        if (roofTone < 0.34) roofTint.setRGB(0.86, 0.9, 0.96);
        else if (roofTone < 0.58) roofTint.setRGB(0.99, 0.95, 0.89);
        else if (roofTone < 0.78) roofTint.setRGB(0.88, 0.93, 0.85);
        else roofTint.setRGB(0.94, 0.94, 0.94);
        roofTint.multiplyScalar(0.82 + rng() * 0.26);
        // Walls use the exact OSM outer and inner rings. A procedural roof pitch
        // is fitted to each footprint; heights and architectural details are illustrative.
        for (const local of localRings) {
          const winding =
            Math.sign(
              local.reduce((sum, p, j) => {
                const q = local[(j + 1) % local.length];
                return sum + p[0] * q[1] - q[0] * p[1];
              }, 0),
            ) || 1;
          for (let i = 0; i < local.length; i++) {
            const a = local[i],
              b = local[(i + 1) % local.length];
            const ts = [0, 1];
            const vLo = Math.min(a[1], b[1]),
              vHi = Math.max(a[1], b[1]);
            for (const cut of [
              midV - bd * 0.3,
              midV - bd * 0.12,
              midV,
              midV + bd * 0.12,
              midV + bd * 0.3,
            ]) {
              if (cut > vLo + 1e-4 && cut < vHi - 1e-4)
                ts.push((cut - a[1]) / (b[1] - a[1]));
            }
            ts.sort((p, q) => p - q);
            for (let j = 1; j < ts.length; j++) {
              const t0 = ts[j - 1], t1 = ts[j];
              const la = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0];
              const lb = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
              const pa = world(la[0], la[1]),
                pb = world(lb[0], lb[1]),
                ya = roofY(la[1]),
                yb = roofY(lb[1]);
              const length = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
              // World-scaled UVs: one plaster tile per 2.6 m of wall
              appendWallEdge(pa, pb, ya, yb, length / 2.6, white);
              if (Math.abs(ya - yb) < 0.05 && length > 2) {
                // Eave edge: overhanging tile skirt + dark fascia board below.
                const tx = (pb[0] - pa[0]) / length,
                  tz = (pb[1] - pa[1]) / length;
                const nxE = tz * winding,
                  nzE = -tx * winding;
                const pushRoofVert = (x: number, y: number, z: number) => {
                  roofVertices.push(x, y, z);
                  roofUvs.push(x / 3.2, z / 3.2);
                  roofColors.push(roofTint.r, roofTint.g, roofTint.b);
                };
                const o1x = pa[0] + nxE * 0.72,
                  o1z = pa[1] + nzE * 0.72;
                const o2x = pb[0] + nxE * 0.72,
                  o2z = pb[1] + nzE * 0.72;
                pushRoofVert(pa[0], ya + 0.04, pa[1]);
                pushRoofVert(pb[0], yb + 0.04, pb[1]);
                pushRoofVert(o2x, yb - 0.14, o2z);
                pushRoofVert(pa[0], ya + 0.04, pa[1]);
                pushRoofVert(o2x, yb - 0.14, o2z);
                pushRoofVert(o1x, ya - 0.14, o1z);
                add(
                  "box",
                  "roofTrim",
                  (o1x + o2x) / 2,
                  (ya + yb) / 2 - 0.2,
                  (o1z + o2z) / 2,
                  length + 0.3,
                  0.2,
                  0.12,
                  -Math.atan2(tz, tx),
                );
              }
            }
            const pa = world(a[0], a[1]),
              pb = world(b[0], b[1]),
              ya = roofY(a[1]),
              yb = roofY(b[1]),
              length = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
            if (length > 4) {
              const angle = -Math.atan2(pb[1] - pa[1], pb[0] - pa[0]);
              add(
                "box",
                "trim",
                (pa[0] + pb[0]) / 2,
                0.65,
                (pa[1] + pb[1]) / 2,
                length,
                1.25,
                0.45,
                angle,
              );
              const nx = ((pb[1] - pa[1]) / length) * winding,
                nz = (-(pb[0] - pa[0]) / length) * winding;
              const nearMain = (() => {
                if (Math.abs(ya - yb) > 0.05) return false;
                const ox = (pa[0] + pb[0]) / 2 + nx * 3.0;
                const oz = (pa[1] + pb[1]) / 2 + nz * 3.0;
                for (const road of roads) {
                  if (!road.main) continue;
                  if (
                    pointRoadDistance(ox, oz, [road]).distance <
                    road.width / 2 + 2.4
                  )
                    return true;
                }
                return false;
              })();
              if (nearMain) {
                // Nanhou Street shopfront: timber posts carrying a waist eave,
                // timber infill panels, shop doors and hanging lanterns.
                const stripDepth = 1.15;
                add(
                  "eaveStrip",
                  "roof",
                  (pa[0] + pb[0]) / 2 + nx * stripDepth * 0.5,
                  4.12,
                  (pa[1] + pb[1]) / 2 + nz * stripDepth * 0.5,
                  length + 0.5,
                  1,
                  stripDepth,
                  Math.atan2(nx, nz),
                );
                add(
                  "box",
                  "roofTrim",
                  (pa[0] + pb[0]) / 2 + nx * stripDepth,
                  3.95,
                  (pa[1] + pb[1]) / 2 + nz * stripDepth,
                  length + 0.5,
                  0.16,
                  0.12,
                  angle,
                );
                add(
                  "box",
                  "timber",
                  (pa[0] + pb[0]) / 2 + nx * 0.18,
                  3.86,
                  (pa[1] + pb[1]) / 2 + nz * 0.18,
                  length + 0.1,
                  0.22,
                  0.34,
                  angle,
                );
                const bays = Math.max(2, Math.round(length / 3.0));
                for (let j = 0; j <= bays; j++) {
                  const t = j / bays;
                  const px = pa[0] + (pb[0] - pa[0]) * t + nx * 0.92;
                  const pz = pa[1] + (pb[1] - pa[1]) * t + nz * 0.92;
                  add("box", "timber", px, 2.0, pz, 0.26, 3.78, 0.26, angle);
                  add("box", "trim", px, 0.34, pz, 0.36, 0.5, 0.36, angle);
                }
                for (let j = 0; j < bays; j++) {
                  const t = (j + 0.5) / bays;
                  const bx = pa[0] + (pb[0] - pa[0]) * t + nx * 0.2;
                  const bz = pa[1] + (pb[1] - pa[1]) * t + nz * 0.2;
                  const bayW = length / bays - 0.4;
                  add("box", "shopfront", bx, 2.2, bz, bayW, 3.3, 0.14, angle);
                  if (j % 2 === 0) {
                    add(
                      "box",
                      "door",
                      bx + nx * 0.1,
                      1.5,
                      bz + nz * 0.1,
                      Math.min(1.55, bayW * 0.62),
                      2.3,
                      0.12,
                      angle,
                    );
                    // Shop plaque (匾额) above the door, in front of the planks.
                    if (plaqueIndex < 26 && rng() < 0.55) {
                      const pmat = plaqueMats[plaqueIndex++ % plaqueMats.length];
                      const qx = bx + nx * 0.34,
                        qz = bz + nz * 0.34;
                      add("box", "timber", qx - nx * 0.04, 3.1, qz - nz * 0.04, 1.58, 0.56, 0.07, angle);
                      const plaque = new THREE.Mesh(plaqueGeo, pmat);
                      plaque.position.set(qx, 3.1, qz);
                      plaque.rotation.y = Math.atan2(nx, nz);
                      group.add(plaque);
                    }
                  } else
                    add(
                      "box",
                      "timber",
                      bx + nx * 0.1,
                      2.62,
                      bz + nz * 0.1,
                      bayW * 0.92,
                      0.12,
                      0.16,
                      angle,
                    );
                }
                for (let j = 0; j <= bays; j += 2) {
                  const t = j / bays;
                  const lx = pa[0] + (pb[0] - pa[0]) * t + nx * 0.72;
                  const lz = pa[1] + (pb[1] - pa[1]) * t + nz * 0.72;
                  add("box", "timber", lx, 3.62, lz, 0.06, 0.34, 0.06, angle);
                  add("sphere", "lantern", lx, 3.26, lz, 0.3, 0.4, 0.3);
                }
                // Upper storey above the waist eave: a timber belt course and a
                // row of lattice windows break up the tall street wall.
                if (h > 8.2) {
                  const bayW2 = length / bays - 0.4;
                  const winW = Math.min(1.2, bayW2 * 0.55);
                  const winY = 6.4;
                  const winMat2 = rng() < 0.5 ? "windowB" : "windowA";
                  for (let j = 0; j < bays; j++) {
                    const t = (j + 0.5) / bays;
                    const wx = pa[0] + (pb[0] - pa[0]) * t + nx * 0.08;
                    const wz = pa[1] + (pb[1] - pa[1]) * t + nz * 0.08;
                    add("box", winMat2, wx, winY, wz, winW, 1.05, 0.08, angle);
                    add("box", "timber", wx, winY - 0.6, wz, winW + 0.16, 0.09, 0.2, angle);
                  }
                  add(
                    "box",
                    "timber",
                    (pa[0] + pb[0]) / 2 + nx * 0.1,
                    winY - 0.98,
                    (pa[1] + pb[1]) / 2 + nz * 0.1,
                    length + 0.1,
                    0.18,
                    0.24,
                    angle,
                  );
                }
              } else {
                const count = Math.min(8, Math.floor(length / 6));
                const doorH = Math.min(2.65, h * 0.28);
                for (let j = 1; j <= count; j++) {
                  const t = j / (count + 1),
                    wx = pa[0] + (pb[0] - pa[0]) * t + nx * 0.1,
                    wz = pa[1] + (pb[1] - pa[1]) * t + nz * 0.1;
                  add("box", "door", wx, 0.25 + doorH / 2, wz, 1.42, doorH, 0.2, angle);
                  // stone lintel above and a stepped threshold below
                  add("box", "trim", wx, 0.25 + doorH + 0.14, wz, 1.84, 0.24, 0.34, angle);
                  add(
                    "box",
                    "trim",
                    wx + nx * 0.18,
                    0.14,
                    wz + nz * 0.18,
                    1.72,
                    0.18,
                    0.62,
                    angle,
                  );
                }
                if (h > 7.5) {
                  const winCount = Math.min(5, Math.floor(length / 8));
                  const winMat = rng() < 0.45 ? "windowB" : "windowA";
                  for (let j = 1; j <= winCount; j++) {
                    const t = j / (winCount + 1),
                      wx = pa[0] + (pb[0] - pa[0]) * t + nx * 0.14,
                      wz = pa[1] + (pb[1] - pa[1]) * t + nz * 0.14;
                    add("box", winMat, wx, h * 0.68, wz, 1.12, 1.05, 0.08, angle);
                    // timber sill catches light beneath the lattice
                    add("box", "timber", wx, h * 0.68 - 0.6, wz, 1.3, 0.09, 0.2, angle);
                  }
                }
              }
            }
          }
        }
        const flat = localRings.flat();
        const faces = THREE.ShapeUtils.triangulateShape(
          localRings[0].map((p) => new THREE.Vector2(...p)),
          localRings.slice(1).map((r) => r.map((p) => new THREE.Vector2(...p))),
        );
        // The roof surface is curved across the slope (举折), so each triangle
        // is clipped into narrow bands and re-heighted at every vertex.
        const cutLines = [
          midV - bd * 0.3,
          midV - bd * 0.12,
          midV,
          midV + bd * 0.12,
          midV + bd * 0.3,
        ];
        const clipBand = (triangle, lo, hi) => {
          let poly = triangle;
          for (const [edge, keepAbove] of [
            [lo, true],
            [hi, false],
          ] as [number, boolean][]) {
            if (!Number.isFinite(edge)) continue;
            const next = [];
            for (let i = 0; i < poly.length; i++) {
              const a = poly[i],
                b = poly[(i + 1) % poly.length],
                inA = keepAbove ? a[1] >= edge - 1e-4 : a[1] <= edge + 1e-4,
                inB = keepAbove ? b[1] >= edge - 1e-4 : b[1] <= edge + 1e-4;
              if (inA) next.push(a);
              if (inA !== inB) {
                const t = (edge - a[1]) / (b[1] - a[1]);
                next.push([a[0] + (b[0] - a[0]) * t, edge]);
              }
            }
            poly = next;
          }
          return poly;
        };
        const bands: [number, number][] = [
          [-Infinity, cutLines[0]],
          [cutLines[0], cutLines[1]],
          [cutLines[1], cutLines[2]],
          [cutLines[2], cutLines[3]],
          [cutLines[3], cutLines[4]],
          [cutLines[4], Infinity],
        ];
        for (const face of faces) {
          const tri = face.map((index) => flat[index]);
          for (const [lo, hi] of bands) {
            const vertices = clipBand(tri, lo, hi);
            for (let i = 1; i < vertices.length - 1; i++)
              for (const p of [vertices[0], vertices[i], vertices[i + 1]]) {
                const wp = world(p[0], p[1]);
                roofVertices.push(wp[0], roofY(p[1]) + 0.09, wp[1]);
                roofUvs.push(p[0] / 3.6, p[1] / 5.2);
                roofColors.push(roofTint.r, roofTint.g, roofTint.b);
              }
          }
        }
        // Only ridge portions that lie over a real roof receive a ridge cap.
        const intersections = [];
        for (const local of localRings)
          for (let i = 0; i < local.length; i++) {
            const a = local[i],
              b = local[(i + 1) % local.length];
            if ((a[1] <= midV && b[1] > midV) || (b[1] <= midV && a[1] > midV))
              intersections.push(
                a[0] + ((b[0] - a[0]) * (midV - a[1])) / (b[1] - a[1]),
              );
          }
        intersections.sort((a, b) => a - b);
        const ridgeAngle = -Math.atan2(uz, ux);
        for (let i = 0; i < intersections.length - 1; i += 2) {
          const p = world((intersections[i] + intersections[i + 1]) / 2, midV);
          add(
            "box",
            "ridge",
            p[0],
            h + rh + 0.35,
            p[1],
            intersections[i + 1] - intersections[i] + 0.3,
            0.38,
            0.48,
            ridgeAngle,
          );
          // Upturned ridge-end horns (脊端翘角) at both gable ends.
          for (const [side, u] of [
            [-1, intersections[i]],
            [1, intersections[i + 1]],
          ] as [number, number][]) {
            const ep = world(u, midV);
            add(
              "ridgeEnd",
              "ridge",
              ep[0],
              h + rh + 0.2,
              ep[1],
              0.9,
              0.82,
              2.4,
              ridgeAngle + (side < 0 ? Math.PI : 0),
            );
          }
        }
        const area =
          Math.abs(
            ring.reduce((sum, p, i) => {
              const q = ring[(i + 1) % ring.length];
              return sum + p[0] * q[1] - q[0] * p[1];
            }, 0),
          ) / 2;
        if (
          area / (bw * bd) > 0.88 &&
          localRings.length === 1 &&
          bd < 31 &&
          bw < 65
        ) {
          const gSaddle = saddleB ? "saddleB" : "saddle";
          const gSaddleCap = saddleB ? "saddleCapB" : "saddleCap";
          for (const u of [minU + 0.3, maxU - 0.3]) {
            const p = world(u, midV);
            add(
              gSaddle,
              "whiteWall",
              p[0],
              h,
              p[1],
              12,
              rh * 1.78,
              bd + 0.3,
              -Math.atan2(uz, ux),
            );
            add(
              gSaddleCap,
              "roofTrim",
              p[0],
              h,
              p[1],
              12,
              rh * 1.78,
              bd + 0.3,
              -Math.atan2(uz, ux),
            );
          }
        }
        for (const inner of localRings.slice(1)) {
          const u = inner.reduce((sum, p) => sum + p[0], 0) / inner.length,
            v = inner.reduce((sum, p) => sum + p[1], 0) / inner.length;
          const iw =
              Math.max(...inner.map((p) => p[0])) -
              Math.min(...inner.map((p) => p[0])),
            id =
              Math.max(...inner.map((p) => p[1])) -
              Math.min(...inner.map((p) => p[1]));
          if (iw > 6 && id > 6 && inPolygon(u, v, inner)) {
            const p = world(u, v);
            add(
              "box",
              "courtyard",
              p[0],
              0.12,
              p[1],
              iw * 0.72,
              0.14,
              id * 0.72,
              -Math.atan2(uz, ux),
            );
            if (iw > 12 && id > 12 && rng() > 0.52) {
              add("box", "garden", p[0], 0.23, p[1], 4, 0.32, 4);
              tree(p[0], p[1], Math.min(4.1, Math.min(iw, id) * 0.15));
            }
          }
        }
        occupied.push({
          x: centerX,
          z: centerZ,
          w:
            Math.max(...ring.map((p) => p[0])) -
            Math.min(...ring.map((p) => p[0])),
          d:
            Math.max(...ring.map((p) => p[1])) -
            Math.min(...ring.map((p) => p[1])),
        });
      }
    }
    const wallGeo = new THREE.BufferGeometry();
    wallGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(wallVertices, 3),
    );
    wallGeo.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(wallColors, 3),
    );
    wallGeo.setAttribute("uv", new THREE.Float32BufferAttribute(wallUvs, 2));
    wallGeo.computeVertexNormals();
    materials.footprintWalls = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      map: pbr.plaster.map,
      normalMap: pbr.plaster.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.95,
    });
    const wallMesh = new THREE.Mesh(wallGeo, materials.footprintWalls);
    wallMesh.castShadow = wallMesh.receiveShadow = true;
    group.add(wallMesh);
    const roofGeo = new THREE.BufferGeometry();
    roofGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(roofVertices, 3),
    );
    roofGeo.setAttribute("uv", new THREE.Float32BufferAttribute(roofUvs, 2));
    roofGeo.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(roofColors, 3),
    );
    roofGeo.computeVertexNormals();
    const roofMesh = new THREE.Mesh(roofGeo, materials.roofFootprint);
    roofMesh.castShadow = roofMesh.receiveShadow = true;
    group.add(roofMesh);
  } else {
    // Give named houses a richer courtyard while keeping the verified road clear.
    for (const point of points) {
      if (point.id === "heart-tree") continue;
      if (
        /街|巷|坊$|入口|出口/.test(point.name) &&
        !/故居|水榭|吟台|小黄楼|衣锦坊/.test(point.name)
      )
        continue;
      let spot = null;
      for (const [dx, dz] of [
        [0, 0],
        [-20, 0],
        [20, 0],
        [0, -24],
        [0, 24],
        [-28, -22],
        [28, 22],
      ]) {
        const x = point.x + dx,
          z = point.z + dz;
        if (!blocked(x, z, 37, 42) && !overlaps(x, z, 37, 42)) {
          spot = { x, z, w: 37, d: 42 };
          break;
        }
      }
      if (spot) {
        occupied.push(spot);
        courtyard(spot.x, spot.z, spot.w, spot.d, true);
      }
    }
    // Reproducible courtyard lots are fitted around the street topology. These
    // are interpretative massing rather than claims of exact building footprints.
    for (let z = bounds.minZ + 21; z < bounds.maxZ - 16; z += 38) {
      for (
        let x = bounds.minX + 20 + (Math.round(z / 38) % 2) * 3;
        x < bounds.maxX - 15;
        x += 37
      ) {
        let w = 31 + rng() * 3,
          d = 31 + rng() * 3;
        if (!blocked(x, z, w, d) && !overlaps(x, z, w, d)) {
          occupied.push({ x, z, w, d });
          courtyard(x, z, w, d);
        } else {
          // Smaller street-front houses fill narrow parcels between alleys.
          w = 17;
          d = 19;
          if (!blocked(x, z, w, d, 0.8) && !overlaps(x, z, w, d)) {
            occupied.push({ x, z, w, d });
            house(x, z, w, d, 9 + rng() * 5);
          }
        }
      }
    }
  }
  onProgress(0.72);
  // Low garden pockets and occasional old banyans soften the dense historic fabric.
  for (let z = bounds.minZ + 14; z < bounds.maxZ - 12; z += 22)
    for (let x = bounds.minX + 13; x < bounds.maxX - 12; x += 23) {
      const tx = x + (rng() - 0.5) * 21,
        tz = z + (rng() - 0.5) * 21;
      const nearest = pointRoadDistance(tx, tz, roads);
      const isPark = landscapePolygons.some(
        (p) => p.kind === "park" && inPolygon(tx, tz, p.ring),
      );
      const nearBuilding = occupied.some(
        (p) =>
          Math.abs(tx - p.x) < p.w / 2 + 21 &&
          Math.abs(tz - p.z) < p.d / 2 + 21,
      );
      if (
        inPolygon(tx, tz, polygon) &&
        (isPark || nearBuilding) &&
        !landscapePolygons.some(
          (p) => p.kind === "water" && inPolygon(tx, tz, p.ring),
        ) &&
        !overlaps(tx, tz, 7, 7) &&
        nearest.distance > nearest.width / 2 + 3.5 &&
        rng() > (isPark ? 0.18 : 0.63)
      ) {
        if (rng() > 0.6)
          add("box", "garden", tx, 0.2, tz, 5 + rng() * 3, 0.25, 5 + rng() * 3);
        tree(tx, tz, 3.1 + rng() * 2.6, rng() > 0.82);
      }
    }
  // Nanhou Street shop banners (招幌) hung from the lantern posts, with potted
  // shrubs and stone benches giving the pedestrian street a lived-in scale.
  const bannerTexture = (text: string, bg: string, fg: string) => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 384;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 128, 384);
    ctx.strokeStyle = fg;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 7;
    ctx.strokeRect(11, 11, 106, 362);
    ctx.globalAlpha = 1;
    ctx.fillStyle = fg;
    ctx.font = "700 80px 'Songti SC','SimSun','Noto Serif CJK SC',serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const chars = [...text];
    const step = Math.min(100, 300 / chars.length);
    const start = 192 - (step * (chars.length - 1)) / 2;
    chars.forEach((ch, i) => ctx.fillText(ch, 64, start + i * step));
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  };
  const bannerSpecs = [
    ["聚春园", "#efe5cc", "#7a2a1c"],
    ["同利肉燕", "#e9dfc4", "#3b3f63"],
    ["永和鱼丸", "#eee2c7", "#8a3324"],
    ["茉莉花茶", "#dfe8d2", "#2f5a3d"],
    ["油纸伞", "#e8d8bb", "#7a4a22"],
    ["寿山石", "#e5dbc5", "#5a3b2a"],
    ["牛角梳", "#e9dec8", "#3d4a55"],
    ["福州漆器", "#d8c8b3", "#4a2a22"],
  ];
  const bannerMats = bannerSpecs.map(([text, bg, fg]) => {
    const map = bannerTexture(text, bg, fg);
    return new THREE.MeshStandardMaterial({
      map,
      side: THREE.FrontSide,
      roughness: 0.92,
      emissive: new THREE.Color("#ffd9a0"),
      emissiveMap: map,
      emissiveIntensity: 0.03,
    });
  });
  const bannerGeo = new THREE.PlaneGeometry(0.72, 2.1);
  let bannerIndex = 0;
  let propSeed = 1;
  const propRnd = () => {
    propSeed = (Math.imul(propSeed, 1664525) + 1013904223) >>> 0;
    return propSeed / 4294967296;
  };
  // A double row of tiny stone bollards and lanterns makes Nanhou Street legible.
  for (const road of roads.filter((r) => r.main))
    for (let i = 1; i < road.path.length; i++) {
      const a = road.path[i - 1],
        b = road.path[i],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        length = Math.hypot(dx, dz);
      const steps = Math.floor(length / 18);
      for (let j = 1; j <= steps; j++)
        for (const side of [-1, 1]) {
          const t = j / (steps + 1),
            x = a[0] + dx * t - (dz / length) * side * (road.width / 2 - 0.7),
            z = a[1] + dz * t + (dx / length) * side * (road.width / 2 - 0.7);
          // unit vector pointing from the post toward the street centre
          const inX = (dz / length) * side,
            inZ = -(dx / length) * side;
          add("box", "trim", x, 0.7, z, 0.7, 1.4, 0.7);
          if (j % 2 === 1) {
            add("box", "timber", x, 2.8, z, 0.18, 5.6, 0.18);
            add("sphere", "lantern", x, 5.3, z, 0.55, 0.7, 0.55);
            // bracket arm reaching over the street + hanging cloth banner
            add(
              "box",
              "timber",
              x + inX * 0.56,
              4.98,
              z + inZ * 0.56,
              1.22,
              0.1,
              0.1,
              -Math.atan2(inZ, inX),
            );
            const bannerMat = bannerMats[bannerIndex++ % bannerMats.length];
            const bannerYaw = Math.atan2(dx / length, dz / length);
            const bx = x + inX * 0.88,
              bz = z + inZ * 0.88;
            // Two front-facing planes back to back so the text reads correctly
            // from both directions along the street.
            for (const flip of [0, Math.PI]) {
              const banner = new THREE.Mesh(bannerGeo, bannerMat);
              const yaw = bannerYaw + flip;
              banner.position.set(
                bx - Math.sin(bannerYaw) * (flip ? 0.012 : 0),
                3.9,
                bz - Math.cos(bannerYaw) * (flip ? 0.012 : 0),
              );
              banner.rotation.y = yaw;
              group.add(banner);
            }
          } else {
            // potted shrub beside the bollard
            add("pot", "pot", x + inX * 0.55, 0.43, z + inZ * 0.55, 1, 1, 1);
            const ls = 0.62 + propRnd() * 0.2;
            add(
              "leaf",
              `leaf${1 + Math.floor(propRnd() * 4)}`,
              x + inX * 0.55,
              1.18 + ls * 0.4,
              z + inZ * 0.55,
              ls,
              ls * 0.82,
              ls,
              propRnd() * 6,
            );
          }
          if (j % 4 === 0) {
            // stone bench along the kerb
            const bx = x + inX * 1.35,
              bz = z + inZ * 1.35;
            const benchAngle = -Math.atan2(dz / length, dx / length);
            add("box", "trim", bx, 0.58, bz, 1.7, 0.16, 0.62, benchAngle);
            for (const off of [-0.62, 0.62])
              add(
                "box",
                "trim",
                bx + (dx / length) * off,
                0.28,
                bz + (dz / length) * off,
                0.2,
                0.56,
                0.56,
                benchAngle,
              );
          }
        }
    }
  // ---------------------------------------------------------------------------
  // Street life, landmark structures, water and greenery
  // ---------------------------------------------------------------------------
  const boxLocal = (cx, cz, th, dx, dz) => [
    cx + Math.cos(th) * dx + Math.sin(th) * dz,
    cz - Math.sin(th) * dx + Math.cos(th) * dz,
  ];
  const roadMetrics = (road) => {
    const segs = [];
    let total = 0;
    for (let i = 1; i < road.path.length; i++) {
      const a = road.path[i - 1],
        b = road.path[i];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.01) continue;
      segs.push({ a, b, len, start: total });
      total += len;
    }
    return { segs, total };
  };
  const sampleRoad = (metrics, s) => {
    let seg = metrics.segs[metrics.segs.length - 1];
    for (const item of metrics.segs)
      if (s >= item.start && s <= item.start + item.len) {
        seg = item;
        break;
      }
    const t = Math.min(1, Math.max(0, (s - seg.start) / seg.len));
    return {
      x: seg.a[0] + (seg.b[0] - seg.a[0]) * t,
      z: seg.a[1] + (seg.b[1] - seg.a[1]) * t,
      dx: (seg.b[0] - seg.a[0]) / seg.len,
      dz: (seg.b[1] - seg.a[1]) / seg.len,
    };
  };
  const ringCrossingsX = (ring, zc) => {
    const xs = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        b = ring[(i + 1) % ring.length];
      if ((a[1] <= zc && b[1] > zc) || (b[1] <= zc && a[1] > zc))
        xs.push(a[0] + ((b[0] - a[0]) * (zc - a[1])) / (b[1] - a[1]));
    }
    return xs.sort((p, q) => p - q);
  };

  const mainRoad = roads.find((r) => r.main);
  if (mainRoad) {
    const mm = roadMetrics(mainRoad);
    // Pedestrians strolling along Nanhou Street and the side lanes.
    const clothMats = ["cloth1", "cloth2", "cloth3", "cloth4", "cloth5"];
    const addPerson = (x, z, yaw, scale) => {
      const cloth = clothMats[Math.floor(rng() * clothMats.length)];
      add("body", cloth, x, 0.115, z, scale, scale, scale, yaw);
      add("sphere", "skin", x, 0.115 + 1.56 * scale, z, 0.27 * scale, 0.29 * scale, 0.27 * scale);
      add("sphere", "hair", x, 0.115 + 1.65 * scale, z, 0.29 * scale, 0.17 * scale, 0.29 * scale);
    };
    for (let i = 0; i < 86; i++) {
      const p = sampleRoad(mm, (0.04 + rng() * 0.92) * mm.total);
      const off = (rng() - 0.5) * 2 * (mainRoad.width / 2 - 1.7);
      const scale = (rng() < 0.09 ? 0.62 : 0.93) + rng() * 0.12;
      addPerson(p.x - p.dz * off, p.z + p.dx * off, rng() * Math.PI * 2, scale);
    }
    for (const road of roads.filter((r) => !r.main && r.width <= 11 && r.width >= 5)) {
      const m2 = roadMetrics(road);
      if (m2.total < 45) continue;
      for (let k = 0; k < 3; k++) {
        const p = sampleRoad(m2, rng() * m2.total);
        const off = (rng() - 0.5) * 2 * Math.max(0.8, road.width / 2 - 1.4);
        addPerson(p.x - p.dz * off, p.z + p.dx * off, rng() * Math.PI * 2, 0.92 + rng() * 0.12);
      }
    }
    // Market stalls with striped cloth awnings and baskets of goods.
    const awningMats = ["awning1", "awning2", "awning3"];
    const goodsMats = ["goods1", "goods2", "goods3", "goods4"];
    const stallSpots = 8;
    for (let k = 0; k < stallSpots; k++) {
      const p = sampleRoad(mm, (0.07 + ((k + 0.5) / stallSpots) * 0.86) * mm.total);
      const side = k % 2 ? 1 : -1;
      const off = side * (mainRoad.width / 2 - 3.0);
      const cx = p.x - p.dz * off,
        cz = p.z + p.dx * off;
      const inX = p.dz * side,
        inZ = -p.dx * side;
      const th = Math.atan2(inX, inZ);
      add("box", "timber", cx, 0.88, cz, 2.5, 0.1, 1.0, th);
      for (const [ox, oz] of [[-1.1, -0.4], [1.1, -0.4], [-1.1, 0.4], [1.1, 0.4]]) {
        const [px, pz] = boxLocal(cx, cz, th, ox, oz);
        add("box", "timber", px, 0.44, pz, 0.1, 0.86, 0.1, th);
      }
      for (const [ox, oz] of [[-1.28, -0.56], [1.28, -0.56], [-1.28, 0.56], [1.28, 0.56]]) {
        const [px, pz] = boxLocal(cx, cz, th, ox, oz);
        add("box", "timber", px, 1.3, pz, 0.08, 2.6, 0.08, th);
      }
      add("eaveStrip", awningMats[k % 3], cx - inX * 0.9, 2.62, cz - inZ * 0.9, 3.0, 1.0, 1.8, th);
      for (let g = 0; g < 3; g++) {
        const [gx, gz] = boxLocal(cx, cz, th, -0.8 + g * 0.8, g % 2 ? 0.18 : -0.14);
        if (g === 1) add("pot", "pot", gx, 1.08, gz, 1.25, 0.5, 1.25);
        else add("sphere", goodsMats[(k + g) % 4], gx, 1.0, gz, 0.34, 0.2, 0.34);
      }
    }
    // Paifang archways (牌坊) at the north and south mouths of the street.
    const paifang = (x, z, th, s = 1) => {
      for (const off of [-6.4, -2.7, 2.7, 6.4]) {
        const [cx, cz] = boxLocal(x, z, th, off * s, 0);
        add("box", "trim", cx, 0.45, cz, 0.95 * s, 0.9, 0.95 * s, th);
        add("box", "lacquer", cx, 3.1 * s, cz, 0.44 * s, 5.3 * s, 0.44 * s, th);
      }
      for (const [y, h] of [[4.55, 0.34], [5.45, 0.42]])
        add("box", "lacquer", x, y * s, z, 5.7 * s, h * s, 0.36 * s, th);
      add("roof", "roof", x, 6.05 * s, z, 6.9 * s, 1.25 * s, 2.1 * s, th);
      add("box", "ridge", x, 7.34 * s, z, 6.7 * s, 0.22 * s, 0.3 * s, th);
      for (const side of [-1, 1]) {
        const [hx, hz] = boxLocal(x, z, th, side * 3.35 * s, 0);
        add(
          "ridgeEnd",
          "ridge",
          hx,
          7.15 * s,
          hz,
          0.8 * s,
          0.75 * s,
          2.2,
          th + (side < 0 ? Math.PI : 0),
        );
      }
      for (const side of [-1, 1]) {
        const [bx, bz] = boxLocal(x, z, th, side * 4.55 * s, 0);
        add("box", "lacquer", bx, 3.85 * s, bz, 3.4 * s, 0.3 * s, 0.34 * s, th);
        add("box", "lacquer", bx, 4.55 * s, bz, 3.4 * s, 0.32 * s, 0.34 * s, th);
        add("roof", "roof", bx, 5.05 * s, bz, 4.3 * s, 1.0 * s, 1.8 * s, th);
        add("box", "ridge", bx, 6.09 * s, bz, 4.2 * s, 0.2 * s, 0.26 * s, th);
        const [hx, hz] = boxLocal(x, z, th, side * 6.65 * s, 0);
        add(
          "ridgeEnd",
          "ridge",
          hx,
          5.95 * s,
          hz,
          0.65 * s,
          0.62 * s,
          2.0,
          th + (side < 0 ? Math.PI : 0),
        );
        add("sphere", "lantern", bx, 3.25 * s, bz, 0.42 * s, 0.52 * s, 0.42 * s);
        add("box", "timber", bx, 3.62 * s, bz, 0.05, 0.24 * s, 0.05);
      }
      // Name board readable from both ends of the street.
      const alongX = Math.sin(th),
        alongZ = Math.cos(th);
      for (const flip of [0, Math.PI]) {
        const board = new THREE.Mesh(archGeo, archMat);
        board.position.set(
          x + alongX * (flip ? -0.2 : 0.2) * s,
          5.0 * s,
          z + alongZ * (flip ? -0.2 : 0.2) * s,
        );
        board.rotation.y = th + flip;
        board.scale.setScalar(s);
        group.add(board);
      }
    };
    if (mm.total > 120) {
      const pn = sampleRoad(mm, 46);
      paifang(pn.x, pn.z, Math.atan2(pn.dx, pn.dz), 1);
      const ps = sampleRoad(mm, mm.total - 46);
      paifang(ps.x, ps.z, Math.atan2(ps.dx, ps.dz), 1);
    }
  }

  const pavilion = (x, z, size = 4.2, th = 0, raised = 0.45) => {
    add("box", "trim", x, raised / 2, z, size + 0.7, raised, size + 0.7, th);
    const half = size / 2 - 0.28;
    for (const [ox, oz] of [[-half, -half], [half, -half], [-half, half], [half, half]]) {
      const [cx, cz] = boxLocal(x, z, th, ox, oz);
      add("box", "trim", cx, raised + 0.16, cz, 0.42, 0.32, 0.42, th);
      add("box", "lacquer", cx, raised + 1.85, cz, 0.24, 3.1, 0.24, th);
    }
    for (const side of [-1, 1]) {
      const [bx, bz] = boxLocal(x, z, th, 0, side * half);
      add("box", "lacquer", bx, raised + 3.3, bz, size - 0.4, 0.2, 0.2, th);
      const [cx2, cz2] = boxLocal(x, z, th, side * half, 0);
      add("box", "lacquer", cx2, raised + 3.3, cz2, 0.2, 0.2, size - 0.4, th);
    }
    const roofY = raised + 3.42;
    add("roof", "roof", x, roofY + 0.9, z, size + 2.2, 1.5, size + 2.2, th);
    add("box", "ridge", x, roofY + 0.9 + 1.55, z, size + 2.0, 0.22, 0.28, th);
    for (const side of [-1, 1]) {
      const [hx, hz] = boxLocal(x, z, th, (side * (size + 2.0)) / 2, 0);
      add(
        "ridgeEnd",
        "ridge",
        hx,
        roofY + 0.9 + 1.32,
        hz,
        0.7,
        0.68,
        2.2,
        th + (side < 0 ? Math.PI : 0),
      );
    }
    for (const side of [-1, 1]) {
      const [bx, bz] = boxLocal(x, z, th, 0, side * (half - 0.1));
      add("box", "timber", bx, raised + 0.42, bz, size - 1.0, 0.1, 0.42, th);
      const [cx2, cz2] = boxLocal(x, z, th, side * (half - 0.1), 0);
      add("box", "timber", cx2, raised + 0.42, cz2, 0.42, 0.1, size - 1.0, th);
    }
    add("box", "timber", x, roofY + 1.55, z, 0.05, 0.5, 0.05);
    add("sphere", "lantern", x, roofY + 1.2, z, 0.34, 0.44, 0.34);
  };

  const corridor = (x1, z1, x2, z2, width = 2.8) => {
    const dx = x2 - x1,
      dz = z2 - z1,
      len = Math.hypot(dx, dz);
    const ux = dx / len,
      uz = dz / len;
    const th = -Math.atan2(uz, ux);
    const n = Math.max(2, Math.round(len / 3.4));
    const step = len / n;
    for (let i = 0; i <= n; i++) {
      const t = i * step;
      const cx = x1 + ux * t,
        cz = z1 + uz * t;
      for (const side of [-1, 1]) {
        const px = cx - uz * side * (width / 2),
          pz = cz + ux * side * (width / 2);
        add("box", "trim", px, 0.22, pz, 0.36, 0.44, 0.36, th);
        add("box", "lacquer", px, 1.7, pz, 0.2, 2.7, 0.2, th);
      }
    }
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) * step;
      const cx = x1 + ux * t,
        cz = z1 + uz * t;
      add("roof", "roof", cx, 3.35, cz, step + 0.7, 0.95, width + 1.9, th);
      add("box", "ridge", cx, 4.33, cz, step + 0.6, 0.18, 0.24, th);
      for (const side of [-1, 1]) {
        const bx = cx - uz * side * (width / 2 - 0.15),
          bz = cz + ux * side * (width / 2 - 0.15);
        add("box", "timber", bx, 0.56, bz, step - 0.2, 0.1, 0.42, th);
        add("box", "timber", bx, 0.86, bz, step - 0.2, 0.1, 0.08, th);
      }
    }
  };

  // Water bodies: stone embankments, lotus pads, flowers and reeds.
  const waterPolys = landscapePolygons.filter((p) => p.kind === "water");
  for (const poly of waterPolys) {
    const ring = poly.ring;
    const isCanal = ring.length > 30;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        b = ring[(i + 1) % ring.length];
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        len = Math.hypot(dx, dz);
      if (len < 0.2) continue;
      const mx = (a[0] + b[0]) / 2,
        mz = (a[1] + b[1]) / 2;
      add("box", "trim", mx, 0.22, mz, len + 0.25, 0.5, 0.55, -Math.atan2(dz, dx));
      let inX = -dz / len,
        inZ = dx / len;
      if (!inPolygon(mx + inX * 1.2, mz + inZ * 1.2, ring)) {
        inX = -inX;
        inZ = -inZ;
      }
      for (let k = 0; k < (isCanal ? 2 : 3); k++) {
        if (rng() > (isCanal ? 0.55 : 0.85)) continue;
        const t = rng();
        const depth = 0.6 + rng() * (isCanal ? 2.8 : 1.8);
        const px = a[0] + dx * t + inX * depth,
          pz = a[1] + dz * t + inZ * depth;
        if (!inPolygon(px, pz, ring)) continue;
        const r = 0.32 + rng() * 0.5;
        add("disc", "lotus", px, 0.18, pz, r, 0.035, r, rng() * 6);
        if (rng() < 0.22)
          add("sphere", "lotusFlower", px + r * 0.3, 0.3, pz + r * 0.2, 0.16, 0.18, 0.16);
      }
      if (rng() < (isCanal ? 0.42 : 0.6)) {
        const t = rng();
        const px = a[0] + dx * t + inX * (0.35 + rng() * 0.5),
          pz = a[1] + dz * t + inZ * (0.35 + rng() * 0.5);
        if (inPolygon(px, pz, ring))
          for (let s = 0; s < 3; s++) {
            const h = 1.1 + rng() * 1.2;
            const rx = px + (rng() - 0.5) * 0.5,
              rz = pz + (rng() - 0.5) * 0.5;
            add("trunk", "reed", rx, 0.15 + h * 0.5, rz, 0.05, h, 0.05, rng() * 6);
            add(
              "leafCard",
              `leafCard${1 + Math.floor(rng() * 4)}`,
              rx,
              0.15 + h * 0.95,
              rz,
              0.7 + rng() * 0.4,
              0.9 + rng() * 0.5,
              0.7,
              rng() * 6,
            );
          }
      }
    }
  }

  // Waterside pavilion (水榭) on the pond near the southern lanes, linked to
  // the west bank by a zigzag stone bridge.
  const pond = waterPolys.find((p) => {
    const xs = p.ring.map((q) => q[0]),
      zs = p.ring.map((q) => q[1]);
    return Math.max(...xs) < 80 && Math.min(...zs) > 90 && Math.max(...zs) < 160;
  });
  if (pond) {
    const ring = pond.ring;
    const cx = ring.reduce((s, q) => s + q[0], 0) / ring.length;
    const cz = ring.reduce((s, q) => s + q[1], 0) / ring.length;
    let px = cx,
      pz = cz;
    if (!inPolygon(px, pz, ring)) {
      outer: for (let dx = -8; dx <= 8; dx += 1)
        for (let dz = -12; dz <= 12; dz += 1)
          if (inPolygon(cx + dx, cz + dz, ring)) {
            px = cx + dx;
            pz = cz + dz;
            break outer;
          }
    }
    pavilion(px, pz, 3.6, 0, 0.42);
    const xs = ringCrossingsX(ring, pz);
    let leftBank = px - 2.2;
    for (let i = 0; i + 1 < xs.length; i += 2)
      if (px >= xs[i] && px <= xs[i + 1]) leftBank = xs[i];
    const slabs = 4;
    const bx0 = px - 2.1,
      bx1 = leftBank - 1.1;
    for (let i = 0; i < slabs; i++) {
      const t = (i + 0.5) / slabs;
      add(
        "box",
        "trim",
        bx0 + (bx1 - bx0) * t,
        0.3,
        pz + (i % 2 ? 0.5 : -0.5),
        Math.abs(bx1 - bx0) / slabs + 0.4,
        0.16,
        1.35,
        0,
      );
    }
    add("rock", "trim", leftBank - 1.6, 0.5, pz + 2.2, 1.1, 1.3, 1.0, 0.6);
    add("rock", "trim", leftBank - 1.2, 0.35, pz - 2.0, 0.8, 0.9, 0.75, 1.7);
    bamboo(leftBank - 2.4, pz - 3.0, 6, 0.9);
    flowers(leftBank - 2.0, pz + 3.0, 1.1, 6);
  }

  // Stone arch bridge across the western canal.
  const canal = waterPolys.find((p) => p.ring.length > 30);
  if (canal) {
    const zc = 100;
    const xs = ringCrossingsX(canal.ring, zc);
    if (xs.length >= 2) {
      const x0 = xs[0] - 1.8,
        x1 = xs[1] + 1.8;
      const n = 11;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const x = x0 + (x1 - x0) * t;
        const y = 0.42 + Math.sin(Math.PI * t) * 1.75;
        const w = (x1 - x0) / n + 0.12;
        add("box", "trim", x, y, zc, w, 0.3, 3.0);
        for (const side of [-1, 1]) {
          add("box", "trim", x, y + 0.62, zc + side * 1.32, 0.16, 0.8, 0.16);
          add("box", "trim", x, y + 1.0, zc + side * 1.32, w + 0.06, 0.12, 0.16);
        }
      }
      for (const side of [-1, 1]) {
        const ex = side < 0 ? x0 - 1.2 : x1 + 1.2;
        for (let k = 0; k < 2; k++)
          add("box", "trim", ex + side * k * 1.3, 0.3 - k * 0.12, zc, 1.4, 0.24, 3.0);
      }
    }
  }

  // Park: a pavilion with a covered corridor, banyans, bamboo and rockery.
  const park = landscapePolygons.find((p) => p.kind === "park");
  if (park) {
    const ring = park.ring;
    const cx = ring.reduce((s, q) => s + q[0], 0) / ring.length;
    const cz = ring.reduce((s, q) => s + q[1], 0) / ring.length;
    pavilion(cx + 4, cz + 2, 4.4, 0.15, 0.42);
    corridor(cx + 8, cz + 2, cx + 26, cz + 6, 2.8);
    for (const [ox, oz, sz, banyan] of [
      [-22, -12, 6.6, true],
      [16, -18, 5.2, true],
      [-26, 14, 4.6, false],
      [24, 20, 5.4, false],
    ] as [number, number, number, boolean][]) {
      const tx = cx + ox,
        tz = cz + oz;
      if (inPolygon(tx, tz, ring)) tree(tx, tz, sz, banyan);
    }
    bamboo(cx - 18, cz - 2, 9, 1.1);
    bamboo(cx - 10, cz + 16, 7, 1.0);
    flowers(cx - 2, cz - 8, 1.8, 9);
    add("rock", "trim", cx - 3, 0.6, cz + 8, 1.5, 1.7, 1.2, 0.4);
    add("rock", "trim", cx + 1, 0.4, cz + 9.5, 1.0, 1.1, 0.9, 1.3);
  }

  const heartPoint = points.find((p) => p.id === "heart-tree");
  if (heartPoint) {
    const heartTree = createHeartTree(pbr);
    heartTree.position.set(heartPoint.x, 0, heartPoint.z);
    group.add(heartTree);
  }
  finish();
  onProgress(1);
  return {
    group,
    bounds,
    points,
    roads,
    origin: ORIGIN,
    stats: { courtyards: occupied.length, roads: roads.length },
    dispose() {
      group.traverse((object) => {
        object.geometry?.dispose();
        if (object.material) {
          const list = Array.isArray(object.material) ? object.material : [object.material];
          list.forEach((material) => material.dispose());
        }
      });
      (Object.values(materials) as any[]).forEach((material: any) => material.dispose());
      for (const set of Object.values(pbr)) {
        const textures = set as any;
        textures.map?.dispose();
        textures.normalMap?.dispose();
        textures.roughnessMap?.dispose();
      }
      group.traverse((object) => {
        if (object.isInstancedMesh) object.dispose?.();
      });
      scene.remove(group);
    },
  };
}
