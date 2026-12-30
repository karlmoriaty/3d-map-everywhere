import * as THREE from "three";

// PBR texture sets for the district, processed from Minecraft Java resource packs:
// albedo + OptiFine/LabPBR specular/roughness maps from xsrealism + xsrealism-pbr,
// foliage and bark from demon-nation-realism-512x (see public/textures and
// src/ultra/THIRD_PARTY_NOTICES.md for licences and processing notes).

export interface PbrSet {
  map: THREE.Texture;
  normalMap?: THREE.Texture;
  roughnessMap?: THREE.Texture;
}

const BASE = `${import.meta.env.BASE_URL}textures/`;

function loadTexture(loader: THREE.TextureLoader, file: string, srgb: boolean) {
  return new Promise<THREE.Texture>((resolve, reject) => {
    loader.load(
      BASE + file,
      (texture) => {
        texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.anisotropy = 16;
        resolve(texture);
      },
      undefined,
      () => reject(new Error(`纹理加载失败：${file}`)),
    );
  });
}

async function loadSet(
  loader: THREE.TextureLoader,
  files: { map: string; normal?: string; rough?: string },
): Promise<PbrSet> {
  const [map, normalMap, roughnessMap] = await Promise.all([
    loadTexture(loader, files.map, true),
    files.normal ? loadTexture(loader, files.normal, false) : Promise.resolve(undefined),
    files.rough ? loadTexture(loader, files.rough, false) : Promise.resolve(undefined),
  ]);
  return { map, normalMap, roughnessMap };
}

export async function loadAlleyPbr() {
  const loader = new THREE.TextureLoader();
  const [roof, paving, plaster, wood, stone, cobble, grass, leaves, blossom, bark] =
    await Promise.all([
      loadSet(loader, { map: "roof-albedo.jpg", normal: "roof-normal.jpg", rough: "roof-rough.jpg" }),
      loadSet(loader, { map: "paving-albedo.jpg", normal: "paving-normal.jpg", rough: "paving-rough.jpg" }),
      loadSet(loader, { map: "plaster-albedo.jpg", normal: "plaster-normal.jpg" }),
      loadSet(loader, { map: "wood-albedo.jpg", normal: "wood-normal.jpg", rough: "wood-rough.jpg" }),
      loadSet(loader, { map: "stone-albedo.jpg", normal: "stone-normal.jpg" }),
      loadSet(loader, { map: "cobble-albedo.jpg", normal: "cobble-normal.jpg" }),
      loadSet(loader, { map: "grass-albedo.jpg", normal: "grass-normal.jpg", rough: "grass-rough.jpg" }),
      loadSet(loader, { map: "leaves.png" }),
      loadSet(loader, { map: "leaves-blossom.png" }),
      loadSet(loader, { map: "bark-albedo.jpg" }),
    ]);
  return { roof, paving, plaster, wood, stone, cobble, grass, leaves, blossom, bark };
}

export type AlleyPbr = Awaited<ReturnType<typeof loadAlleyPbr>>;

// Repeat is baked per material: a cloned texture shares the decoded image but can tile at its own rate.
export function tiled(set: PbrSet, rx = 1, ry = rx): PbrSet {
  const clone = (texture?: THREE.Texture) => {
    if (!texture) return undefined;
    const copy = texture.clone();
    copy.repeat.set(rx, ry);
    copy.needsUpdate = true;
    return copy;
  };
  return { map: clone(set.map)!, normalMap: clone(set.normalMap), roughnessMap: clone(set.roughnessMap) };
}
