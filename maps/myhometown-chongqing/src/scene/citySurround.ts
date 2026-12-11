import * as THREE from 'three';
import { TextureBundle } from '../textures';
import { AnimatedEntity } from '../types';
import { buildFacadeKit, InstanceCollector } from './facadeKit';
import type { PartKey } from './facadeKit';

export interface CitySurroundResult {
  group: THREE.Group;
  animated: AnimatedEntity[];
  buildingCount: number;
  detailedCount: number;
  partCount: number;
  drawCalls: number;
}

/**
 * A city around the diorama instead of a diorama in a void.
 *
 * The plinth is a museum object floating at y ≈ -13; the surround treats that
 * height as street level, so the diorama block becomes a raised terrace in a
 * real city — which is exactly how Chongqing is built.
 *
 * Near blocks are assembled from the full facade kit (recessed window, security
 * cage, AC unit, balcony, awning, tiled roof) instead of being textured boxes.
 * Far blocks stay simple: at 100 m a cage is sub-pixel and the triangle budget
 * belongs to the ring the camera actually reads.
 */
export function buildCitySurround(textures: TextureBundle): CitySurroundResult {
  const group = new THREE.Group();
  group.name = 'CitySurround';
  const animated: AnimatedEntity[] = [];

  const GROUND_Y = -13.02;
  const KEEP_OUT_X = 17.5;
  const KEEP_OUT_Z = 15.0;
  /** Blocks inside this radius get the full facade kit. */
  const DETAIL_RADIUS = 84;

  // ---- Street level slab -------------------------------------------------
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x1b1f25,
    roughness: 0.88,
    metalness: 0.06,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), groundMat);
  ground.rotation.x = -Math.PI * 0.5;
  ground.position.y = GROUND_Y;
  group.add(ground);

  // Paved streets, not decorative lines: the traffic needs something to run on.
  const stripMat = new THREE.MeshStandardMaterial({
    color: 0x171a1e,
    roughness: 0.95,
    metalness: 0.02,
  });
  const stripGeo = new THREE.PlaneGeometry(180, 7);
  stripGeo.rotateX(-Math.PI * 0.5);
  const laneMat = new THREE.MeshBasicMaterial({ color: 0x555b61, transparent: true, opacity: 0.18 });
  const laneGeo = new THREE.PlaneGeometry(180, 0.28);
  laneGeo.rotateX(-Math.PI * 0.5);
  for (let i = -4; i <= 4; i++) {
    const strip = new THREE.Mesh(stripGeo, stripMat);
    strip.position.set(0, GROUND_Y + 0.01, i * 34);
    group.add(strip);
    const strip2 = new THREE.Mesh(stripGeo, stripMat);
    strip2.rotation.y = Math.PI * 0.5;
    strip2.position.set(i * 34, GROUND_Y + 0.01, 0);
    group.add(strip2);

    // Centre lane line
    const lane = new THREE.Mesh(laneGeo, laneMat);
    lane.position.set(0, GROUND_Y + 0.03, i * 34);
    group.add(lane);
    const lane2 = new THREE.Mesh(laneGeo, laneMat);
    lane2.rotation.y = Math.PI * 0.5;
    lane2.position.set(i * 34, GROUND_Y + 0.03, 0);
    group.add(lane2);
  }

  // ---- Simple block shell (used by far blocks and as the mass for near ones)
  const blockGeo = new THREE.BoxGeometry(1, 1, 1);
  blockGeo.translate(0, 0.5, 0);
  const uvAttr = blockGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uvAttr.count; i++) {
    uvAttr.setXY(i, uvAttr.getX(i) * 2, uvAttr.getY(i) * 5);
  }
  uvAttr.needsUpdate = true;

  const farWinTex = (textures.windowVariants[3] ?? textures.windowVariants[0]).clone();
  farWinTex.wrapS = THREE.RepeatWrapping;
  farWinTex.wrapT = THREE.RepeatWrapping;
  farWinTex.needsUpdate = true;

  const makeBlockMaterial = (tint: number, emissive: number) =>
    new THREE.MeshStandardMaterial({
      map: farWinTex,
      emissiveMap: farWinTex,
      emissive: new THREE.Color(emissive),
      emissiveIntensity: 0.55,
      color: tint,
      roughness: 0.82,
      metalness: 0.04,
    });

  // ---- Facade kit for the near blocks ------------------------------------
  const kitWinTex = (textures.windowVariants[3] ?? textures.windowVariants[0]).clone();
  kitWinTex.wrapS = THREE.RepeatWrapping;
  kitWinTex.wrapT = THREE.RepeatWrapping;
  kitWinTex.needsUpdate = true;

  const kit = buildFacadeKit(textures.windowVariants, kitWinTex);
  const collector = new InstanceCollector();

  const bands = [
    {
      heightRange: [4.5, 10] as [number, number],
      widthRange: [4, 7] as [number, number],
      depthRange: [4, 7] as [number, number],
      count: 62,
      roofRatio: 0.78,
      minDist: 40,
      maxDist: 78,
      mat: makeBlockMaterial(0x2a2724, 0xc07d42),
    },
    {
      heightRange: [10, 22] as [number, number],
      widthRange: [5, 8] as [number, number],
      depthRange: [5, 8] as [number, number],
      count: 72,
      roofRatio: 0.34,
      minDist: 52,
      maxDist: 110,
      mat: makeBlockMaterial(0x242326, 0xa8693a),
    },
    {
      heightRange: [22, 44] as [number, number],
      widthRange: [6, 10] as [number, number],
      depthRange: [6, 10] as [number, number],
      count: 38,
      roofRatio: 0,
      minDist: 68,
      maxDist: 150,
      mat: makeBlockMaterial(0x202329, 0x6f88b8),
    },
  ];

  // mulberry32 — deterministic so the skyline is identical on every build
  let seed = 20261211;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const SIGN_KEYS: PartKey[] = ['sign0', 'sign1', 'sign2', 'sign3', 'sign4', 'sign5'];

  let total = 0;
  let detailed = 0;

  // Body matrix carries scale; the anchor carries translation + yaw only, so
  // local facade coordinates are not scaled twice.
  const bodyMatrix = new THREE.Matrix4();
  const anchor = new THREE.Matrix4();
  const bodyPos = new THREE.Vector3();
  const bodyQuat = new THREE.Quaternion();
  const bodyScale = new THREE.Vector3();
  const euler = new THREE.Euler();

  const worldVec = new THREE.Vector3();
  const partQuat = new THREE.Quaternion();
  const partScale = new THREE.Vector3();
  const partMatrix = new THREE.Matrix4();

  for (const band of bands) {
    const mesh = new THREE.InstancedMesh(blockGeo, band.mat, band.count);
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    // Per-instance tint: one material, three wall families (mosaic tile, cement
    // render, blue-grey brick) so a street does not read as one extruded blob.
    const tints = new THREE.InstancedBufferAttribute(new Float32Array(band.count * 3), 3);
    let placed = 0;
    let guard = 0;

    while (placed < band.count && guard < band.count * 40) {
      guard += 1;

      const ringSpan = band.maxDist - band.minDist;
      const ringCount = 4;
      const ringIdx = Math.floor(rnd() * ringCount);
      const radius = band.minDist + (ringIdx + 0.5) * (ringSpan / ringCount) + (rnd() - 0.5) * 6;
      const slots = Math.max(8, Math.round((Math.PI * 2 * radius) / 14));
      const slot = Math.floor(rnd() * slots);
      const angle = ((slot + (rnd() - 0.5) * 0.6) / slots) * Math.PI * 2;
      const px = Math.cos(angle) * radius;
      const pz = Math.sin(angle) * radius;

      if (Math.abs(px) < KEEP_OUT_X + band.widthRange[0] * 0.5 &&
          Math.abs(pz) < KEEP_OUT_Z + band.depthRange[0] * 0.5) {
        continue;
      }

      const w = band.widthRange[0] + rnd() * (band.widthRange[1] - band.widthRange[0]);
      const d = band.depthRange[0] + rnd() * (band.depthRange[1] - band.depthRange[0]);
      const h = band.heightRange[0] + rnd() * (band.heightRange[1] - band.heightRange[0]);
      const yaw = rnd() * Math.PI * 0.5;

      bodyPos.set(px, GROUND_Y, pz);
      bodyQuat.setFromEuler(new THREE.Euler(0, yaw, 0));
      bodyScale.set(w, h, d);
      bodyMatrix.compose(bodyPos, bodyQuat, bodyScale);
      mesh.setMatrixAt(placed, bodyMatrix);
      placed += 1;
      total += 1;

      // Anchor: same placement, no scale
      anchor.compose(bodyPos, bodyQuat, new THREE.Vector3(1, 1, 1));

      const isDetailed = radius < DETAIL_RADIUS;
      if (isDetailed) detailed += 1;

      // ---- Roof -----------------------------------------------------------
      if (rnd() < band.roofRatio) {
        partQuat.copy(bodyQuat);
        partMatrix.compose(
          new THREE.Vector3(px, GROUND_Y + h - 0.15, pz),
          partQuat,
          new THREE.Vector3(w * 1.22, Math.min(w, d) * 0.38, d * 1.22)
        );
        collector.add('roof', partMatrix);
      } else if (isDetailed) {
        worldVec.set((rnd() - 0.5) * w * 0.5, h, (rnd() - 0.5) * d * 0.5).applyMatrix4(anchor);
        partMatrix.compose(worldVec, bodyQuat, new THREE.Vector3(1.7, 1.9, 1.7));
        collector.add('tank', partMatrix);
      }

      // Wall tint families
      const tintRoll = rnd();
      const tint = tintRoll < 0.42
        ? [0.72, 0.66, 0.58]   // mosaic tile, warm
        : tintRoll < 0.74
          ? [0.58, 0.58, 0.60] // cement render, neutral
          : [0.46, 0.50, 0.58]; // blue-grey brick
      tints.setXYZ(placed - 1, tint[0], tint[1], tint[2]);

      // ---- Shopfront sign + lanterns -------------------------------------
      if (rnd() < 0.7) {
        const signKey = SIGN_KEYS[Math.floor(rnd() * SIGN_KEYS.length)];
        const signW = Math.min(5.6, w * 0.8);
        // Keep the sign band just above the ground floor; on a 3-storey block a
        // fixed 3 m would sit halfway up the wall.
        const signY = Math.min(3.4, h * 0.3);
        worldVec.set(0, signY, d * 0.5 + 0.08).applyMatrix4(anchor);
        partQuat.setFromEuler(euler.set(0, yaw, 0));
        partMatrix.compose(worldVec, partQuat, partScale.set(signW, signW * 0.32, 1));
        collector.add(signKey, partMatrix);

        // A pair of lanterns flanking the shopfront
        for (const sx of [-1, 1]) {
          worldVec.set(sx * signW * 0.6, signY - 0.35, d * 0.5 + 0.34).applyMatrix4(anchor);
          partMatrix.compose(worldVec, partQuat, partScale.set(0.85, 0.85, 0.85));
          collector.add('lantern', partMatrix);
        }
      }

      if (!isDetailed) continue;

      // ---- Facade kit -----------------------------------------------------
      const floorH = 2.7;
      const floors = Math.max(1, Math.floor((h - 0.8) / floorH));
      const bays = Math.max(1, Math.round(w / 2.2));
      const winW = Math.min(1.5, (w / bays) * 0.56);
      const winH = Math.min(1.7, floorH * 0.56);

      for (let f = 0; f < floors; f++) {
        const fy = 0.8 + f * floorH + floorH * 0.5;

        for (const sideSign of [-1, 1] as const) {
          const faceZ = sideSign * (d * 0.5);
          const faceYaw = yaw + (sideSign > 0 ? 0 : Math.PI);
          partQuat.setFromEuler(euler.set(0, faceYaw, 0));

          for (let b = 0; b < bays; b++) {
            const bx = -w * 0.5 + (w / bays) * (b + 0.5);

            // Reveal
            worldVec.set(bx, fy, faceZ).applyMatrix4(anchor);
            partMatrix.compose(worldVec, partQuat, partScale.set(winW, winH, 0.3));
            collector.add('reveal', partMatrix);

            // Glass, pushed back inside the reveal
            worldVec.set(bx, fy, faceZ - sideSign * 0.27).applyMatrix4(anchor);
            partMatrix.compose(worldVec, partQuat, partScale.set(winW * 0.92, winH * 0.92, 1));
            const roll = rnd();
            const glassKey: PartKey = roll < 0.32 ? 'glassLit0' : roll < 0.56 ? 'glassLit1' : 'glassDim';
            collector.add(glassKey, partMatrix);

            // Security cage
            if (rnd() < 0.62) {
              worldVec.set(bx, fy, faceZ).applyMatrix4(anchor);
              partMatrix.compose(worldVec, partQuat, partScale.set(winW * 1.08, winH * 1.04, 0.55));
              collector.add('cage', partMatrix);
            }

            // AC unit
            if (rnd() < 0.32) {
              worldVec.set(bx + winW * 0.78, fy - winH * 0.6, faceZ + sideSign * 0.2).applyMatrix4(anchor);
              partMatrix.compose(worldVec, partQuat, partScale.set(0.95, 1.15, 1.15));
              collector.add('ac', partMatrix);
            }
          }
        }

        // Balcony on alternate floors
        if (f % 2 === 1) {
          worldVec.set(0, fy - floorH * 0.42, d * 0.5 + 0.4).applyMatrix4(anchor);
          partQuat.setFromEuler(euler.set(0, yaw, 0));
          partMatrix.compose(worldVec, partQuat, partScale.set(w * 0.5, 1, 1));
          collector.add('balcony', partMatrix);
        }
      }

      // Shopfront awning
      if (rnd() < 0.5) {
        worldVec.set(0, 3.1, d * 0.5).applyMatrix4(anchor);
        partQuat.setFromEuler(euler.set(0, yaw, 0));
        partMatrix.compose(worldVec, partQuat, partScale.set(w * 0.78, 1, 1.5));
        collector.add(rnd() < 0.5 ? 'awningRed' : 'awningBlue', partMatrix);
      }
    }

    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor = tints;
    mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = true;
    group.add(mesh);
  }

  // ---- Street traffic and pedestrians ------------------------------------
  // The surround had buildings and signs but nobody on the street, which is what
  // made it read as a model rather than a place. Both are instanced, so a few
  // hundred actors cost three draw calls.
  {
    const coatColors = [
      new THREE.Color(0x2c3340), new THREE.Color(0x1d2a3a), new THREE.Color(0x5a2f2a),
      new THREE.Color(0x3d4a3a), new THREE.Color(0x6b5d4a), new THREE.Color(0x8a8f96),
    ];
    const streetLines = [-3, -1, 1, 3].map((i) => i * 34);
    const inTerrace = (x: number, z: number) => Math.abs(x) < 21 && Math.abs(z) < 19;

    for (const line of streetLines) {
      for (let t = -112; t <= 112; t += 42) {
        // Cars along the X-running street (lane offset toward +Z)
        const jitterA = (rnd() - 0.5) * 5;
        const cx = t + jitterA;
        const cz = line + 1.7;
        if (!inTerrace(cx, cz)) {
          const mat = new THREE.Matrix4().compose(
            new THREE.Vector3(cx, GROUND_Y, cz),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0)),
            new THREE.Vector3(2.6, 2.6, 2.6)
          );
          collector.add('taxiBody', mat);
          collector.add('taxiGlass', mat);
          collector.add('taxiWheel', mat);
        }

        // Cars along the Z-running street
        const jitterB = (rnd() - 0.5) * 5;
        const zx = line - 1.7;
        const zz = t + jitterB;
        if (!inTerrace(zx, zz)) {
          const mat = new THREE.Matrix4().compose(
            new THREE.Vector3(zx, GROUND_Y, zz),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI * 0.5, 0)),
            new THREE.Vector3(2.6, 2.6, 2.6)
          );
          collector.add('taxiBody', mat);
          collector.add('taxiGlass', mat);
          collector.add('taxiWheel', mat);
        }

        // Pedestrians on the pavement either side
        for (const sideSign of [-1, 1]) {
          if (rnd() > 0.55) continue;
          const ppx = t + (rnd() - 0.5) * 8;
          const ppz = line + sideSign * 3.4 + (rnd() - 0.5) * 1.4;
          if (inTerrace(ppx, ppz)) continue;
          const scale = 1.85 + rnd() * 0.3;
          const bodyMat = new THREE.Matrix4().compose(
            new THREE.Vector3(ppx, GROUND_Y, ppz),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * Math.PI * 2, 0)),
            new THREE.Vector3(scale, scale, scale)
          );
          const coat = coatColors[Math.floor(rnd() * coatColors.length)];
          collector.add('personBody', bodyMat, coat);
          collector.add('personHead', bodyMat);

          // Straight-running street pedestrians
          const pzx = line + sideSign * 3.4 + (rnd() - 0.5) * 1.4;
          const pzz = t + (rnd() - 0.5) * 8;
          if (inTerrace(pzx, pzz)) continue;
          const scale2 = 1.85 + rnd() * 0.3;
          const bodyMat2 = new THREE.Matrix4().compose(
            new THREE.Vector3(pzx, GROUND_Y, pzz),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * Math.PI * 2, 0)),
            new THREE.Vector3(scale2, scale2, scale2)
          );
          const coat2 = coatColors[Math.floor(rnd() * coatColors.length)];
          collector.add('personBody', bodyMat2, coat2);
          collector.add('personHead', bodyMat2);
        }
      }
    }
  }

  const built = collector.build(kit, group);

  return {
    group,
    animated,
    buildingCount: total,
    detailedCount: detailed,
    partCount: built.instances,
    drawCalls: built.meshes,
  };
}
