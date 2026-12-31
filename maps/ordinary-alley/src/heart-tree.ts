import * as THREE from 'three';
import type { AlleyPbr } from './pbr';

// Photo-informed, stylized banyan; dimensions and position are illustrative.
export function createHeartTree(pbr?: AlleyPbr) {
  const tree = new THREE.Group();
  tree.name = '南后街爱心树';
  const tile = (texture: THREE.Texture | undefined, rx = 1, ry = rx) => {
    if (!texture) return undefined;
    const copy = texture.clone();
    copy.repeat.set(rx, ry);
    copy.needsUpdate = true;
    return copy;
  };
  const bark = new THREE.MeshStandardMaterial(
    pbr
      ? { color: '#ffffff', map: tile(pbr.bark.map, 1, 2), roughness: 0.95 }
      : { color: '#665c46', roughness: 1 },
  );
  const stone = new THREE.MeshStandardMaterial(
    pbr
      ? {
          color: '#d6d0bc',
          map: tile(pbr.stone.map, 2, 2),
          normalMap: tile(pbr.stone.normalMap, 2, 2),
          roughness: 0.95,
        }
      : { color: '#a7a38b', roughness: 1 },
  );
  // Blossom leaf atlas from xsrealism, alpha-cutout so the puffs read as foliage
  const leaves = new THREE.MeshStandardMaterial(
    pbr
      ? {
          color: '#ffffff',
          map: tile(pbr.blossom.map, 2, 2),
          alphaTest: 0.01,
          alphaToCoverage: true,
          side: THREE.DoubleSide,
          roughness: 0.82,
        }
      : { color: '#ffffff', roughness: 0.92 },
  );
  const branch = (a, b, bottom, top = bottom * .65) => {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, start.distanceTo(end), 9), bark);
    mesh.position.copy(start).add(end).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.sub(start).normalize());
    mesh.castShadow = mesh.receiveShadow = true;
    tree.add(mesh);
  };
  branch([0, .3, 0], [.55, 4.5, .15], 1.15, .8);
  branch([.55, 4.5, .15], [-.4, 9, 0], .8, .6);
  for (const side of [-1, 1]) {
    branch([.2, 6, 0], [side * 3.2, 12, .3], .6, .34);
    branch([side * 3.2, 12, .3], [side * 6, 17, .2], .34, .09);
    branch([side * 3, 11.5, .3], [side * 7, 13, -1.6], .3, .08);
  }
  for (let i = 0; i < 11; i++) {
    const angle = i * Math.PI * 2 / 11;
    branch([.2, 1.5, 0], [Math.cos(angle) * 2.7, .3, Math.sin(angle) * 2], .26, .12);
  }
  // Dense small clusters follow a heart silhouette with rounded depth, retaining
  // the cleft between the crown's lobes rather than hiding it under large spheres.
  const clusters = [];
  let seed = 14827;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 3400; i++) {
    const x = (random() - .5) * 2.35, y = (random() - .5) * 2.5;
    if ((x*x + y*y - 1) ** 3 - x*x*y*y*y > 0) continue;
    const depth = (random() - .5) * 6.5 * Math.sqrt(Math.max(.15, 1 - (x / 1.3) ** 2));
    clusters.push([x * 8.2, 14.2 + y * 7.2, depth]);
  }
  // Noise-displaced puffs give the canopy an irregular leafy surface instead of
  // smooth icosahedrons.
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  {
    const pos = puffGeo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n =
        Math.sin(v.x * 5.3 + v.y * 3.1) * 0.14 +
        Math.sin(v.y * 6.7 + v.z * 4.3) * 0.12 +
        Math.sin(v.z * 4.1 + v.x * 7.3) * 0.1;
      v.multiplyScalar(1 + n);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    puffGeo.computeVertexNormals();
  }
  const crown = new THREE.InstancedMesh(puffGeo, leaves, clusters.length);
  const dummy = new THREE.Object3D();
  const palette = pbr
    ? ['#b9cd9e', '#a3bb8a', '#c7d8ae', '#93ad7c', '#d3e0b8']
    : ['#365c2c', '#456e32', '#527d38', '#648b42', '#74964c'];
  clusters.forEach((p, i) => {
    dummy.position.set(...p);
    const size = .32 + random() * .48;
    dummy.scale.set(size * 1.25, size * .8, size);
    dummy.rotation.set(random() * 3, random() * 3, random() * 3);
    dummy.updateMatrix();
    crown.setMatrixAt(i, dummy.matrix);
    crown.setColorAt(i, new THREE.Color(palette[Math.floor(random() * palette.length)]));
  });
  crown.castShadow = crown.receiveShadow = true;
  tree.add(crown);
  // Alpha-cutout leaf cards over the canopy rim: individual leaves and blossoms
  // break up the silhouette and catch backlight.
  const cardMat = new THREE.MeshStandardMaterial(
    pbr
      ? {
          color: '#eef6dc',
          map: tile(pbr.blossom.map, 1, 1),
          alphaTest: 0.34,
          alphaToCoverage: true,
          side: THREE.DoubleSide,
          roughness: 0.84,
        }
      : { color: '#ffffff', roughness: 0.92 },
  );
  const cardCount = 1500;
  const cards = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), cardMat, cardCount);
  let cardN = 0;
  for (let i = 0; i < 12000 && cardN < cardCount; i++) {
    const x = (random() - .5) * 2.35, y = (random() - .5) * 2.5;
    if ((x*x + y*y - 1) ** 3 - x*x*y*y*y > 0) continue;
    // Prefer the outer shell so cards fringe the crown rather than fill its core.
    if (Math.sqrt(x * x + y * y) < 0.4 && random() < 0.75) continue;
    const depth = (random() - .5) * 6.5 * Math.sqrt(Math.max(.15, 1 - (x / 1.3) ** 2));
    dummy.position.set(
      x * 8.35 + (random() - .5) * .6,
      14.3 + y * 7.35 + (random() - .5) * .6,
      depth * 1.06,
    );
    const size = .85 + random() * .8;
    dummy.scale.set(size, size, size);
    dummy.rotation.set(random() * Math.PI, random() * Math.PI, random() * Math.PI);
    dummy.updateMatrix();
    cards.setMatrixAt(cardN, dummy.matrix);
    cards.setColorAt(cardN, new THREE.Color(palette[Math.floor(random() * palette.length)]));
    cardN++;
  }
  cards.count = cardN;
  cards.castShadow = false;
  cards.receiveShadow = true;
  tree.add(cards);
  for (let i = 0; i < 20; i++) {
    const x = (random() - .5) * 10, z = (random() - .5) * 3;
    const y = 10 + random() * 3;
    branch([x, y, z], [x + .15, y - 2 - random() * 4, z + .2], .035, .02);
  }
  const bed = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.1, .5, 24), stone);
  bed.position.y = .25;
  bed.receiveShadow = true;
  tree.add(bed);
  tree.rotation.y = .24;
  return tree;
}
