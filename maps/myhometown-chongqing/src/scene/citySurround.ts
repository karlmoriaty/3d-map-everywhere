import * as THREE from 'three';
import { TextureBundle } from '../textures';
import { AnimatedEntity, DynamicUpdateContext } from '../types';

export interface CitySurroundResult {
  group: THREE.Group;
  animated: AnimatedEntity[];
  /** How many instances were dropped, for the diagnostics panel. */
  buildingCount: number;
}

/**
 * A city around the diorama instead of a diorama in a void.
 *
 * The plinth is a museum object floating at y ≈ -13; the surround treats that
 * height as street level, so the diorama block becomes a raised terrace in a
 * real city — which is exactly how Chongqing is built.
 *
 * Everything here is instanced. The core diorama costs ~300k triangles and
 * cannot be duplicated, but 150 surround blocks collapse into three draw calls
 * because they share geometry and vary only by matrix.
 */
/**
 * Unit悬山 gable roof: 1×1 footprint, ridge at y=1 running along Z, both slopes
 * pitched front-to-back. Chongqing's old stock is 小青瓦悬山式 with deep
 * overhanging eaves, per the municipal roofscape guideline, so instances are
 * scaled with an overhang factor rather than flush to the wall.
 */
function makeGableRoofGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const v = new Float32Array([
    // left slope (x < 0)
    -0.5, 0, 0.5, -0.5, 0, -0.5, 0, 1, -0.5,
    -0.5, 0, 0.5, 0, 1, -0.5, 0, 1, 0.5,
    // right slope (x > 0)
    0.5, 0, -0.5, 0.5, 0, 0.5, 0, 1, 0.5,
    0.5, 0, -0.5, 0, 1, 0.5, 0, 1, -0.5,
    // gable end, -Z
    -0.5, 0, -0.5, 0.5, 0, -0.5, 0, 1, -0.5,
    // gable end, +Z
    0.5, 0, 0.5, -0.5, 0, 0.5, 0, 1, 0.5,
  ]);
  geo.setAttribute('position', new THREE.BufferAttribute(v, 3));
  geo.computeVertexNormals();
  return geo;
}

export function buildCitySurround(textures: TextureBundle): CitySurroundResult {
  const group = new THREE.Group();
  group.name = 'CitySurround';
  const animated: AnimatedEntity[] = [];

  const GROUND_Y = -13.02;
  const KEEP_OUT_X = 17.5;   // do not build inside the diorama footprint
  const KEEP_OUT_Z = 15.0;

  // ---- Street level slab -------------------------------------------------
  // Far plane fades into fog; the near ring stays slightly darker so the
  // diorama terrace reads as lit ground above shadowed streets.
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x1b1f25,
    roughness: 0.88,
    metalness: 0.06,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), groundMat);
  ground.rotation.x = -Math.PI * 0.5;
  ground.position.y = GROUND_Y;
  ground.receiveShadow = false;
  group.add(ground);

  // A grid of faint street reflector strips so the ground is not a black void
  const stripMat = new THREE.MeshBasicMaterial({
    color: 0x2a3138,
    transparent: true,
    opacity: 0.55,
  });
  const stripGeo = new THREE.PlaneGeometry(180, 0.5);
  stripGeo.rotateX(-Math.PI * 0.5);
  for (let i = -4; i <= 4; i++) {
    const strip = new THREE.Mesh(stripGeo, stripMat);
    strip.position.set(0, GROUND_Y + 0.01, i * 34);
    group.add(strip);
    const strip2 = new THREE.Mesh(stripGeo, stripMat);
    strip2.rotation.y = Math.PI * 0.5;
    strip2.position.set(i * 34, GROUND_Y + 0.01, 0);
    group.add(strip2);
  }

  // ---- Shared block geometry --------------------------------------------
  // One unit box, scaled per instance. Three height bands use separate meshes
  // so the window grid stretches into a plausible density instead of a smear.
  const blockGeo = new THREE.BoxGeometry(1, 1, 1);
  // Shift the origin to the base so instances sit on the ground
  blockGeo.translate(0, 0.5, 0);

  // Tile the facade UV. A plain box maps 0-1 per face, so a 0-1 window texture
  // ends up as a single smear blown across the whole wall — the surround read as
  // coloured cartons until this was fixed.
  const uv = blockGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 5);
  }
  uv.needsUpdate = true;

  const makeBlockMaterial = (windowTex: THREE.Texture, tint: number, emissive: number) => {
    return new THREE.MeshStandardMaterial({
      map: windowTex,
      emissiveMap: windowTex,
      emissive: new THREE.Color(emissive),
      emissiveIntensity: 0.55,
      color: tint,
      roughness: 0.82,
      metalness: 0.04,
    });
  };

  // UV tiling only works with RepeatWrapping. Cloning keeps the shared diorama
  // texture untouched while letting the surround sample it repeatedly.
  // Use the dim window variant: the bright ones are painted for hero close-ups,
  // and tiled across a 150 m skyline they turn every block into a honeycomb of
  // identical lit cells. Distant stock should be mostly dark with sparse light.
  const winTex = (textures.windowVariants[3] ?? textures.windowVariants[0]).clone();
  winTex.wrapS = THREE.RepeatWrapping;
  winTex.wrapT = THREE.RepeatWrapping;
  winTex.needsUpdate = true;
  // Three concentric bands pushed well clear of the terrace, so the surround
  // reads as a distant skyline rather than a wall of cartons crowding the
  // diorama out of frame.
  const bands = [
    { // low-rise: old stock, deep warm plaster
      heightRange: [4.5, 10] as [number, number],
      widthRange: [4, 7] as [number, number],
      depthRange: [4, 7] as [number, number],
      count: 62,
      roofRatio: 0.78,
      minDist: 40,
      maxDist: 78,
      mat: makeBlockMaterial(winTex, 0x2a2724, 0xc07d42),
    },
    { // mid-rise: brick apartments
      heightRange: [10, 22] as [number, number],
      widthRange: [5, 8] as [number, number],
      depthRange: [5, 8] as [number, number],
      count: 72,
      roofRatio: 0.34,
      minDist: 52,
      maxDist: 110,
      mat: makeBlockMaterial(winTex, 0x242326, 0xa8693a),
    },
    { // towers: distant skyline
      heightRange: [22, 44] as [number, number],
      widthRange: [6, 10] as [number, number],
      depthRange: [6, 10] as [number, number],
      count: 38,
      roofRatio: 0,
      minDist: 68,
      maxDist: 150,
      mat: makeBlockMaterial(winTex, 0x202329, 0x6f88b8),
    },
  ];

  // Deterministic RNG so the skyline is identical on every build
  let seed = 20261211;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  let total = 0;
  const dummy = new THREE.Object3D();
  const roofDummy = new THREE.Object3D();
  const roofMatrices: THREE.Matrix4[] = [];

  for (const band of bands) {
    const mesh = new THREE.InstancedMesh(blockGeo, band.mat, band.count);
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    let placed = 0;
    let guard = 0;

    while (placed < band.count && guard < band.count * 40) {
      guard += 1;

      // Grid placement on a polar lattice with jitter. Pure random angle+radius
      // clumps buildings into knots; a lattice reads as city blocks with lanes
      // between them, and the jitter stops it looking like graph paper.
      const ringSpan = band.maxDist - band.minDist;
      const ringCount = 4;
      const ringIdx = Math.floor(rnd() * ringCount);
      const radius = band.minDist + (ringIdx + 0.5) * (ringSpan / ringCount) + (rnd() - 0.5) * 6;
      const slots = Math.max(8, Math.round((Math.PI * 2 * radius) / 14));
      const slot = Math.floor(rnd() * slots);
      const angle = ((slot + (rnd() - 0.5) * 0.6) / slots) * Math.PI * 2;
      const px = Math.cos(angle) * radius;
      const pz = Math.sin(angle) * radius;

      // Skip anything overlapping the diorama footprint
      if (Math.abs(px) < KEEP_OUT_X + band.widthRange[0] * 0.5 &&
          Math.abs(pz) < KEEP_OUT_Z + band.depthRange[0] * 0.5) {
        continue;
      }

      const w = band.widthRange[0] + rnd() * (band.widthRange[1] - band.widthRange[0]);
      const d = band.depthRange[0] + rnd() * (band.depthRange[1] - band.depthRange[0]);
      const h = band.heightRange[0] + rnd() * (band.heightRange[1] - band.heightRange[0]);

      const yaw = rnd() * Math.PI * 0.5;
      dummy.position.set(px, GROUND_Y, pz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      mesh.setMatrixAt(placed, dummy.matrix);
      placed += 1;

      // 平坡结合: tiled roof on the older stock, flat on the newer towers.
      // Eaves overhang 10% on each side, matching the deep 悬山 eave line.
      if (rnd() < band.roofRatio) {
        const ridge = Math.min(w, d) * 0.38;
        roofDummy.position.set(px, GROUND_Y + h - 0.15, pz);
        roofDummy.rotation.set(0, yaw, 0);
        roofDummy.scale.set(w * 1.22, ridge, d * 1.22);
        roofDummy.updateMatrix();
        roofMatrices.push(roofDummy.matrix.clone());
      }
    }

    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = true;
    group.add(mesh);
    total += placed;
  }

  // One instanced mesh for every pitched roof in the city: 1 draw call.
  if (roofMatrices.length > 0) {
    const roofMat = new THREE.MeshStandardMaterial({
      // 小青瓦: the dark blue-grey that defines the Bayu ridge line.
      color: 0x4c5866,
      roughness: 0.62,
      metalness: 0.12,
      side: THREE.DoubleSide,
    });
    const roofMesh = new THREE.InstancedMesh(
      makeGableRoofGeometry(),
      roofMat,
      roofMatrices.length
    );
    roofMesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    roofMatrices.forEach((m, i) => roofMesh.setMatrixAt(i, m));
    roofMesh.instanceMatrix.needsUpdate = true;
    roofMesh.castShadow = false;
    roofMesh.receiveShadow = false;
    group.add(roofMesh);
  }

  return { group, animated, buildingCount: total };
}
