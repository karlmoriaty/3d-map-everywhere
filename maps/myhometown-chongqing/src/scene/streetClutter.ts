import * as THREE from 'three';
import type { TextureBundle } from '../textures';
import type { SharedShaderUniforms } from '../shaders';
import { createBanyanFoliageMaterial } from '../shaders';

export interface StreetClutterResult {
  group: THREE.Group;
}

/**
 * Fine-grained street-life dressing for the hero street (tierStreet local coords):
 *  - bamboo laundry pole on the diaojiaolou veranda with wind-animated cloths
 *  - terracotta / glazed potted plants along the shopfronts (reusing the banyan leaf atlas)
 *  - stacked red plastic stools, cardboard boxes and zinc downspouts
 * Purely additive decoration; driven by the shared time uniform so it stays in
 * lockstep with the banyan breeze and snow dusting.
 */
export function buildStreetClutter(
  textures: TextureBundle,
  sharedUniforms: SharedShaderUniforms
): StreetClutterResult {
  const group = new THREE.Group();
  group.name = 'StreetClutter';

  const rng = (() => {
    let s = 20260123;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  })();

  // ---- Laundry line on the Level-2 美人靠 veranda (po - rail at y 5.42, z 1.84) ----
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xa98643, roughness: 0.82 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 9.0, 8), poleMat);
  pole.rotation.z = Math.PI * 0.5;
  pole.position.set(-6.2, 5.52, 1.93);
  group.add(pole);

  const clothTexture = () => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    return { c, ctx };
  };
  const makeClothMat = (base: string, accent: string, plaid: boolean) => {
    const { c, ctx } = clothTexture();
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 64, 64);
    if (plaid) {
      ctx.fillStyle = accent;
      for (let i = 0; i < 64; i += 16) {
        ctx.fillRect(i, 0, 5, 64);
        ctx.fillRect(0, i, 64, 5);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      for (let i = 10; i < 64; i += 16) ctx.fillRect(i, 0, 2, 64);
    } else {
      ctx.fillStyle = accent;
      for (let i = 6; i < 64; i += 22) ctx.fillRect(0, i, 64, 2);
    }
    // damp hem shadow
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(20,16,12,0.28)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  };

  const clothSpecs: Array<{ x: number; w: number; h: number; base: string; accent: string; plaid: boolean }> = [
    { x: -10.05, w: 0.44, h: 0.52, base: '#d9cfb9', accent: '#b9ad94', plaid: false },
    { x: -9.15, w: 0.38, h: 0.44, base: '#54718c', accent: '#3d5468', plaid: false },
    { x: -7.85, w: 0.58, h: 0.62, base: '#b65545', accent: '#e2c7a2', plaid: true },
    { x: -5.55, w: 0.42, h: 0.48, base: '#cdc3ae', accent: '#a9a08a', plaid: false },
    { x: -4.5, w: 0.36, h: 0.42, base: '#8b9c6e', accent: '#6f7f55', plaid: true },
  ];
  for (const spec of clothSpecs) {
    const mat = new THREE.MeshStandardMaterial({
      map: makeClothMat(spec.base, spec.accent, spec.plaid),
      roughness: 0.86,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const phase = rng() * 6.28;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = sharedUniforms.uTime;
      shader.uniforms.uSnowWeight = sharedUniforms.uSnowWeight;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uTime;
          uniform float uSnowWeight;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          float hang = 1.0 - uv.y;
          float gust = sin(uTime * 1.7 + ${spec.x.toFixed(2)} * 1.3 + ${phase.toFixed(2)});
          float flutter = sin(uTime * 3.6 + uv.x * 5.0 + ${phase.toFixed(2)}) * 0.5;
          transformed.z += (gust * 0.075 + flutter * 0.035) * hang * hang;
          transformed.x += gust * 0.03 * hang * hang;
          transformed += normal * (uSnowWeight * 0.012 * uv.y);
          `
        );
    };
    const geo = new THREE.PlaneGeometry(spec.w, spec.h, 4, 6);
    geo.translate(0, -spec.h * 0.5, 0);
    const cloth = new THREE.Mesh(geo, mat);
    cloth.position.set(spec.x, 5.49, 1.955);
    cloth.castShadow = false;
    cloth.receiveShadow = true;
    group.add(cloth);
  }

  // ---- Potted plants along shopfronts ----
  const clayMat = new THREE.MeshStandardMaterial({ color: 0x7a5138, roughness: 0.9 });
  const glazeBlueMat = new THREE.MeshStandardMaterial({ color: 0x3d6076, roughness: 0.42, metalness: 0.05 });
  const glazeOchreMat = new THREE.MeshStandardMaterial({ color: 0x9a6a3a, roughness: 0.45 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x241a12, roughness: 1 });
  const potMats = [clayMat, glazeBlueMat, clayMat, glazeOchreMat, clayMat];

  const potSpots: Array<[number, number, number]> = [
    [-9.72, 1.02, 0.245],
    [-8.92, 1.05, 0.205],
    [-7.58, 1.0, 0.265],
    [-6.18, 1.03, 0.22],
    [-4.32, 1.02, 0.2],
    [2.96, 1.03, 0.24],
    [3.84, 1.0, 0.21],
    [7.48, 1.02, 0.255],
    [8.52, 1.05, 0.21],
    [-0.34, 1.02, 0.22],
  ];

  const potGeoCache = new Map<string, THREE.CylinderGeometry>();
  const plantCount = potSpots.length;
  const cardGeo = new THREE.PlaneGeometry(0.62, 0.62);
  const cardGeoB = cardGeo.clone();
  cardGeoB.rotateY(Math.PI * 0.5);
  const leafGeo = mergeQuads(cardGeo, cardGeoB);
  const leafMat = createBanyanFoliageMaterial(textures.banyanLeaf, sharedUniforms);
  const leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, plantCount * 3);
  leafMesh.castShadow = false;
  leafMesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let leafIdx = 0;

  for (let i = 0; i < plantCount; i++) {
    const [px, pz, pr] = potSpots[i];
    const mat = potMats[i % potMats.length];
    const ph = pr * 1.5;
    const key = `${pr.toFixed(3)}_${ph.toFixed(3)}`;
    let potGeo = potGeoCache.get(key);
    if (!potGeo) {
      potGeo = new THREE.CylinderGeometry(pr, pr * 0.72, ph, 12);
      potGeoCache.set(key, potGeo);
    }
    const baseY = 0.24;
    const pot = new THREE.Mesh(potGeo, mat);
    pot.position.set(px, baseY + ph * 0.5, pz);
    pot.castShadow = true;
    pot.receiveShadow = true;
    group.add(pot);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(pr * 1.06, pr * 1.06, ph * 0.14, 12), mat);
    rim.position.set(px, baseY + ph * 0.95, pz);
    group.add(rim);

    const soil = new THREE.Mesh(new THREE.CylinderGeometry(pr * 0.9, pr * 0.9, 0.03, 12), soilMat);
    soil.position.set(px, baseY + ph - 0.01, pz);
    group.add(soil);

    // 3 swaying leaf cards per pot (the MC leaf atlas, tinted by instance colour)
    for (let k = 0; k < 3; k++) {
      dummy.position.set(
        px + (rng() - 0.5) * 0.12,
        baseY + ph + 0.2 + k * 0.13 + rng() * 0.08,
        pz + (rng() - 0.5) * 0.12
      );
      dummy.rotation.set((rng() - 0.5) * 0.5, rng() * Math.PI * 2, (rng() - 0.5) * 0.5);
      const s = 0.7 + rng() * 0.5;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      leafMesh.setMatrixAt(leafIdx, dummy.matrix);
      const shade = 0.26 + rng() * 0.16;
      color.setHSL(0.27 + (rng() - 0.5) * 0.04, 0.38 + rng() * 0.12, shade);
      leafMesh.setColorAt(leafIdx, color);
      leafIdx++;
    }
  }
  leafMesh.instanceMatrix.needsUpdate = true;
  if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true;
  group.add(leafMesh);

  // ---- Red plastic stools (stacked outside hotpot & tea house) ----
  const stoolMat = new THREE.MeshStandardMaterial({ color: 0xb02b21, roughness: 0.52, metalness: 0.02 });
  const seatGeo = new THREE.CylinderGeometry(0.168, 0.148, 0.045, 12);
  const legGeo = new THREE.BoxGeometry(0.028, 0.4, 0.028);
  const addStool = (x: number, z: number, rot: number, stacked: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.24, z);
    g.rotation.y = rot;
    for (let l = 0; l < 4; l++) {
      const ang = (l / 4) * Math.PI * 2 + Math.PI * 0.25;
      const leg = new THREE.Mesh(legGeo, stoolMat);
      leg.position.set(Math.cos(ang) * 0.115, 0.2, Math.sin(ang) * 0.115);
      g.add(leg);
    }
    for (let s = 0; s < stacked; s++) {
      const seat = new THREE.Mesh(seatGeo, stoolMat);
      seat.position.set((rng() - 0.5) * 0.015, 0.415 + s * 0.055, (rng() - 0.5) * 0.015);
      seat.rotation.y = s * 0.4;
      seat.castShadow = true;
      g.add(seat);
    }
    group.add(g);
  };
  addStool(-8.18, 1.28, 0.3, 4);
  addStool(-7.72, 1.56, 1.1, 1);
  addStool(4.32, 1.16, -0.4, 3);
  addStool(4.72, 1.45, 0.6, 1);
  addStool(-2.28, 1.3, 0.2, 2);

  // ---- Cardboard boxes by the tea house ----
  const kraftMat = new THREE.MeshStandardMaterial({ color: 0x9c7f57, roughness: 0.92 });
  const kraftWetMat = new THREE.MeshStandardMaterial({ color: 0x846a48, roughness: 0.8 });
  const box1 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.36, 0.42), kraftWetMat);
  box1.position.set(7.55, 0.24 + 0.18, 1.16);
  box1.rotation.y = 0.16;
  const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.36), kraftMat);
  box2.position.set(7.6, 0.24 + 0.36 + 0.14, 1.14);
  box2.rotation.y = -0.3;
  box1.castShadow = true;
  box2.castShadow = true;
  group.add(box1, box2);

  // ---- Zinc downspouts on shop party walls ----
  const zincMat = new THREE.MeshStandardMaterial({ color: 0x3c4348, roughness: 0.55, metalness: 0.55 });
  for (const [dx, dz, dh] of [
    [-10.66, 0.98, 3.95],
    [2.76, 0.98, 3.9],
    [8.34, 0.98, 3.9],
  ] as Array<[number, number, number]>) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, dh, 8), zincMat);
    pipe.position.set(dx, 0.24 + dh * 0.5, dz);
    group.add(pipe);
    const elbow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.12), zincMat);
    elbow.position.set(dx, 0.24 + dh + 0.03, dz + 0.03);
    group.add(elbow);
  }

  return { group };
}

function mergeQuads(a: THREE.BufferGeometry, b: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  const pos: number[] = [];
  const nrm: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let vo = 0;
  for (const g of [a, b]) {
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const u = g.getAttribute('uv');
    const ix = g.getIndex();
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nrm.push(n.getX(i), n.getY(i), n.getZ(i));
      uv.push(u.getX(i), u.getY(i));
    }
    if (ix) for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + vo);
    vo += p.count;
  }
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(idx);
  return out;
}
