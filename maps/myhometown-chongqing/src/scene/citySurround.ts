import * as THREE from 'three';
import { TextureBundle } from '../textures';
import type { PhotoTextures } from '../textures';
import { AnimatedEntity } from '../types';
import { buildFacadeKit, InstanceCollector, mergeStaticGroup } from './facadeKit';
import { buildApartmentBlock } from './tierStreet';
import { buildCorridorBlock, buildShopHouse, buildStairCoreBlock, buildBayTowerBlock } from './cityBlockTypes';
import type { BlockMaterialSet } from './cityBlockTypes';
import type { PartKey } from './facadeKit';
import { decorateRooftop } from './rooftopClutter';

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
export function buildCitySurround(
  textures: TextureBundle,
  photo: PhotoTextures | null = null
): CitySurroundResult {
  const group = new THREE.Group();
  group.name = 'CitySurround';
  const animated: AnimatedEntity[] = [];

  const GROUND_Y = -13.02;

  /** Clone a shared texture into a tiling copy at the requested density. */
  const tiled = (src: THREE.Texture, rx: number, ry: number) => {
    const t = src.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return t;
  };

  // Wall families. When the scanned CC0 photos loaded, they replace the
  // procedural canvas maps outright — real mortar joints, weathering patches and
  // tone drift are exactly what "photo-real" buys and code cannot fake.
  // Full PBR from the scanned set: colour + normal + roughness. The normal map
  // is what makes a flat wall read as brick instead of wallpaper.
  const pbr = (
    set: { diff: THREE.Texture; normal: THREE.Texture; rough: THREE.Texture },
    rx: number,
    ry: number,
    color: number,
    rough: number
  ) =>
    new THREE.MeshStandardMaterial({
      map: tiled(set.diff, rx, ry),
      normalMap: tiled(set.normal, rx, ry),
      roughnessMap: tiled(set.rough, rx, ry),
      color,
      roughness: rough,
      metalness: 0.02,
    });

  const KEEP_OUT_X = 17.5;
  const KEEP_OUT_Z = 15.0;
  /** Blocks inside this radius get the full facade kit. */
  const DETAIL_RADIUS = 84;
  /**
   * Blocks inside this radius are built by the diorama's own hand-written block
   * generator and merged per material, instead of being instanced primitives.
   * This is the closest the surround can get to the hero tower: same generator,
   * same materials, real balcony slabs and window reveals — at the cost of a
   * per-block merge, which is why only the nearest ring qualifies.
   */
  const FINE_RADIUS = 95;

  // ---- Street level slab -------------------------------------------------
  const groundMat = photo
    ? pbr(photo.asphalt, 9, 9, 0xffffff, 0.86)
    : new THREE.MeshStandardMaterial({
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

  // ---- Block shell --------------------------------------------------------
  // Not a bare box: a plinth at the base, a projecting cornice at the top and
  // three string courses. All details are expressed as a fraction of the unit
  // height, so when an instance is scaled to 8 m or 40 m the plinth still reads
  // as a plinth instead of turning into a 5-storey band.
  const makeShellGeo = (): THREE.BufferGeometry => {
    const parts: THREE.BufferGeometry[] = [];

    const addBox = (
      w: number, h: number, d: number, y: number,
      uScale: [number, number], vScale: [number, number]
    ) => {
      const g = new THREE.BoxGeometry(w, h, d);
      g.translate(0, y + h * 0.5, 0);
      // Per-part UV scaling keeps brick courses the same physical size across
      // the mass, the plinth and the cornice.
      const uvAttr = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uvAttr.count; i++) {
        // BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z (4 verts each)
        const face = Math.floor(i / 4);
        const horiz = face < 2 ? d : w;
        const vert = face === 2 || face === 3 ? d : h;
        uvAttr.setXY(i, uvAttr.getX(i) * horiz * uScale[0], uvAttr.getY(i) * vert * vScale[0]);
      }
      uvAttr.needsUpdate = true;
      g.clearGroups();
      parts.push(g);
    };

    // Mass (slightly inset so the plinth and cornice project past it)
    addBox(0.94, 0.94, 0.94, 0.03, [1, 1], [1, 1]);
    // Plinth
    addBox(1, 0.06, 1, 0, [1, 1], [1, 1]);
    // Cornice
    addBox(1.04, 0.045, 1.04, 0.955, [1, 1], [1, 1]);
    // String courses
    for (const t of [0.25, 0.5, 0.75]) {
      addBox(0.995, 0.008, 0.995, t, [1, 1], [1, 1]);
    }

    // Merge
    let vCount = 0;
    let iCount = 0;
    for (const g of parts) {
      vCount += g.getAttribute('position').count;
      iCount += g.getIndex() ? g.getIndex()!.count : 0;
    }
    const pos = new Float32Array(vCount * 3);
    const nrm = new Float32Array(vCount * 3);
    const uv = new Float32Array(vCount * 2);
    const idx = new Uint32Array(iCount);
    let vOff = 0;
    let iOff = 0;
    for (const g of parts) {
      const p = g.getAttribute('position');
      pos.set(p.array as Float32Array, vOff * 3);
      nrm.set(g.getAttribute('normal').array as Float32Array, vOff * 3);
      uv.set(g.getAttribute('uv').array as Float32Array, vOff * 2);
      const ind = g.getIndex()!;
      for (let i = 0; i < ind.count; i++) idx[iOff + i] = ind.array[i] + vOff;
      vOff += p.count;
      iOff += ind.count;
      g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    return out;
  };

  const blockGeo = makeShellGeo();
  // Far shells used variant[3], the "unlit room" texture — which made every
  // distant window black. Use a lit variant so the skyline reads as inhabited.
  const farWinTex = (textures.windowVariants[0] ?? textures.windowVariants[3]).clone();
  farWinTex.wrapS = THREE.RepeatWrapping;
  farWinTex.wrapT = THREE.RepeatWrapping;
  farWinTex.needsUpdate = true;

  const WALL_FAMILIES = photo
    ? [
        pbr(photo.brick, 1.6, 2.6, 0xffffff, 0.92),
        pbr(photo.plaster, 1.4, 2.2, 0xf0f2f6, 0.95),
        pbr(photo.concrete, 1.5, 2.4, 0xf2f2ee, 0.93),
      ]
    : [
        {
          map: tiled(textures.mosaicAlbedo, 3, 6),
          bumpMap: tiled(textures.mosaicBump, 3, 6),
          bumpScale: 0.012,
          color: 0x9a9791,
          roughness: 0.9,
          metalness: 0.02,
        },
        {
          map: tiled(textures.concreteAlbedo, 3, 5),
          bumpMap: tiled(textures.concreteBump, 3, 5),
          bumpScale: 0.01,
          color: 0x8f9195,
          roughness: 0.94,
          metalness: 0.02,
        },
        {
          map: tiled(textures.vaultBrickAlbedo, 3, 7),
          bumpMap: tiled(textures.vaultBrickBump, 3, 7),
          bumpScale: 0.014,
          color: 0x9a9a96,
          roughness: 0.92,
          metalness: 0.02,
        },
      ];

  const wallMats = WALL_FAMILIES.map((f) => {
    // `f` is already a material when the photo set loaded; otherwise it is a
    // descriptor and needs wrapping.
    const mat = (f as THREE.MeshStandardMaterial).isMaterial
      ? (f as THREE.MeshStandardMaterial)
      : new THREE.MeshStandardMaterial(f as THREE.MeshStandardMaterialParameters);

    // Faint self-illumination: a real night skyline never goes fully black
    // (skyglow keeps the masonry legible).
    mat.emissive = new THREE.Color(0xffffff);
    mat.emissiveMap = mat.map;
    mat.emissiveIntensity = 0.1;
    return mat;
  });

  // Far blocks have no geometric windows, so they keep the window-grid texture
  const makeFarMaterial = (tint: number, emissive: number) =>
    new THREE.MeshStandardMaterial({
      map: tiled(farWinTex, 2, 5),
      emissiveMap: tiled(farWinTex, 2, 5),
      emissive: new THREE.Color(emissive),
      emissiveIntensity: 0.45,
      color: tint,
      roughness: 0.82,
      metalness: 0.04,
    });

  // ---- Facade kit for the near blocks ------------------------------------
  const kitWinTex = (textures.windowVariants[3] ?? textures.windowVariants[0]).clone();
  kitWinTex.wrapS = THREE.RepeatWrapping;
  kitWinTex.wrapT = THREE.RepeatWrapping;
  kitWinTex.needsUpdate = true;

  // Materials shared by every fine block, mirroring the diorama's own palette
  const fineWallMat = photo
    ? pbr(photo.brick, 1.5, 2.8, 0xffffff, 0.92)
    : new THREE.MeshStandardMaterial({
        map: tiled(textures.mosaicAlbedo, 2.2, 5),
        bumpMap: tiled(textures.mosaicBump, 2.2, 5),
        bumpScale: 0.012,
        color: 0x9c9891,
        roughness: 0.9,
      });
  const fineConcreteMat = photo
    ? pbr(photo.concrete, 1.4, 2.4, 0xf2f2ee, 0.93)
    : new THREE.MeshStandardMaterial({
        map: tiled(textures.concreteAlbedo, 2.2, 4),
        bumpMap: tiled(textures.concreteBump, 2.2, 4),
        bumpScale: 0.01,
        color: 0x8f9195,
        roughness: 0.94,
      });
  const fineBrickMat = photo
    ? pbr(photo.brick, 1.7, 3.1, 0xfff4ec, 0.9)
    : new THREE.MeshStandardMaterial({
        map: tiled(textures.vaultBrickAlbedo, 2.4, 5.5),
        bumpMap: tiled(textures.vaultBrickBump, 2.4, 5.5),
        bumpScale: 0.014,
        color: 0x9c948a,
        roughness: 0.93,
      });
  const finePlasterMat = photo
    ? pbr(photo.plaster, 1.3, 2.3, 0xf4f4f0, 0.95)
    : new THREE.MeshStandardMaterial({
        map: tiled(textures.sandstoneAlbedo, 2, 4),
        bumpMap: tiled(textures.sandstoneBump, 2, 4),
        bumpScale: 0.008,
        color: 0xa8a094,
        roughness: 0.96,
      });
  const fineBluestoneMat = new THREE.MeshStandardMaterial({
    map: tiled(textures.bluestoneAlbedo, 2.2, 5),
    bumpMap: tiled(textures.bluestoneBump, 2.2, 5),
    bumpScale: 0.01,
    color: 0x8e9298,
    roughness: 0.94,
  });
  // Painted plaster / bare concrete / mosaic-tile walls. A single brick sheet
  // makes every building the same house; these are a patchwork of the surface
  // finishes an old Chongqing neighbourhood actually has. Materials are shared
  // by every block that draws them, so the variety costs almost no draw calls.
  const finePlasterWarmMat = photo
    ? pbr(photo.plaster, 1.4, 2.4, 0xf3e2c4, 0.95)
    : new THREE.MeshStandardMaterial({
        map: tiled(textures.sandstoneAlbedo, 2, 4),
        bumpMap: tiled(textures.sandstoneBump, 2, 4),
        bumpScale: 0.008,
        color: 0xc8b696,
        roughness: 0.96,
      });
  const finePlasterGreenMat = photo
    ? pbr(photo.plaster, 1.35, 2.2, 0xd4e0c8, 0.95)
    : new THREE.MeshStandardMaterial({
        map: tiled(textures.sandstoneAlbedo, 2, 4),
        bumpMap: tiled(textures.sandstoneBump, 2, 4),
        bumpScale: 0.008,
        color: 0x9fae9b,
        roughness: 0.96,
      });
  const finePlasterRedMat = photo
    ? pbr(photo.plaster, 1.45, 2.5, 0xe8c8bc, 0.95)
    : new THREE.MeshStandardMaterial({
        map: tiled(textures.sandstoneAlbedo, 2, 4),
        bumpMap: tiled(textures.sandstoneBump, 2, 4),
        bumpScale: 0.008,
        color: 0xb59e8c,
        roughness: 0.96,
      });
  const fineConcreteWarmMat = photo
    ? pbr(photo.concrete, 1.5, 2.5, 0xe9d7b6, 0.93)
    : new THREE.MeshStandardMaterial({
        map: tiled(textures.concreteAlbedo, 2.2, 4),
        bumpMap: tiled(textures.concreteBump, 2.2, 4),
        bumpScale: 0.01,
        color: 0xb3a68c,
        roughness: 0.94,
      });
  const fineConcreteCoolMat = photo
    ? pbr(photo.concrete, 1.6, 2.6, 0xc9d2d6, 0.93)
    : new THREE.MeshStandardMaterial({
        map: tiled(textures.concreteAlbedo, 2.2, 4),
        bumpMap: tiled(textures.concreteBump, 2.2, 4),
        bumpScale: 0.01,
        color: 0x8d989e,
        roughness: 0.94,
      });
  // MC-pack PBR walls: retrofitMcMaterials() swaps their bump maps for the
  // pack's normal + roughness maps once the scene is built.
  const fineMcVaultMat = new THREE.MeshStandardMaterial({
    map: tiled(textures.vaultBrickAlbedo, 2.2, 5.2),
    bumpMap: tiled(textures.vaultBrickBump, 2.2, 5.2),
    bumpScale: 0.014,
    color: 0xd8c8ba,
    roughness: 0.92,
  });
  const fineMcConcreteMat = new THREE.MeshStandardMaterial({
    map: tiled(textures.concreteAlbedo, 2.2, 4.2),
    bumpMap: tiled(textures.concreteBump, 2.2, 4.2),
    bumpScale: 0.01,
    color: 0xd6d2ca,
    roughness: 0.94,
  });
  const fineMcBlueMat = new THREE.MeshStandardMaterial({
    map: tiled(textures.bluestoneAlbedo, 2.4, 5.0),
    bumpMap: tiled(textures.bluestoneBump, 2.4, 5.0),
    bumpScale: 0.01,
    color: 0xa2a8ae,
    roughness: 0.93,
  });
  const fineMosaicGreyMat = new THREE.MeshStandardMaterial({
    map: tiled(textures.mosaicAlbedo, 2.6, 4.2),
    bumpMap: tiled(textures.mosaicBump, 2.6, 4.2),
    bumpScale: 0.012,
    color: 0xb2aca2,
    roughness: 0.9,
  });
  const fineMosaicWarmMat = new THREE.MeshStandardMaterial({
    map: tiled(textures.mosaicAlbedo, 2.8, 4.4),
    bumpMap: tiled(textures.mosaicBump, 2.8, 4.4),
    bumpScale: 0.012,
    color: 0xc4ac94,
    roughness: 0.9,
  });

  // Brick sheets — one sheet per variant with its own tiling scale, so
  // neighbouring blocks never line up brick courses.
  const brickSheetMats: THREE.Material[] = photo
    ? photo.brickVariants.map((set, i) =>
        pbr(
          set,
          1.7 + (i % 2) * 0.12,
          3.1 + (i % 3) * 0.14,
          i === 1 ? 0xf0e6dc : i === 2 ? 0xe8e2da : 0xffffff,
          0.92
        )
      )
    : [fineWallMat, fineBrickMat, finePlasterMat];

  const wallPalette: THREE.Material[] = [
    ...brickSheetMats,
    fineWallMat,
    fineBrickMat,
    finePlasterMat,
    finePlasterWarmMat,
    finePlasterGreenMat,
    finePlasterRedMat,
    fineConcreteMat,
    fineConcreteWarmMat,
    fineConcreteCoolMat,
    fineMcVaultMat,
    fineMcConcreteMat,
    fineMcBlueMat,
    fineMosaicGreyMat,
    fineMosaicWarmMat,
    fineBluestoneMat,
  ];

  // Tiled roof material set for the blocks that get a pitched roof
  const roofTileMat = photo
    ? pbr(photo.roof, 3.4, 3.4, 0xffffff, 0.82)
    : new THREE.MeshStandardMaterial({ color: 0x454f5c, roughness: 0.72, metalness: 0.06 });
  const roofTimberMat = photo
    ? pbr(photo.wood, 2.4, 1.6, 0xffffff, 0.9)
    : new THREE.MeshStandardMaterial({ color: 0x2e241c, roughness: 0.88 });
  const roofSnowMat = new THREE.MeshStandardMaterial({ color: 0xe8eef4, roughness: 0.7 });

  const fineCageMat = new THREE.MeshStandardMaterial({ color: 0x24282e, roughness: 0.55, metalness: 0.6 });
  const fineAcMat = new THREE.MeshStandardMaterial({ color: 0xb8b4aa, roughness: 0.72 });
  const fineSteelMat = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.6, metalness: 0.45 });
  const finePotMat = new THREE.MeshStandardMaterial({ color: 0x8a5a44, roughness: 0.9 });
  const finePlantMat = new THREE.MeshStandardMaterial({ color: 0x3f6b3a, roughness: 0.85 });
  const fineRevealMat = new THREE.MeshStandardMaterial({ color: 0x776e62, roughness: 0.95 });
  const LAUNDRY_COLORS = [0xd8d2c4, 0xc4553f, 0x4a6f9c, 0xd8b04a, 0xe8e2d6, 0x7a8f6a];

  // Window panes wrapped as materials for the fine-block generator
  const fineWindowMats = textures.windowVariants.map(
    (tex, i) =>
      new THREE.MeshStandardMaterial({
        map: i === 3 ? textures.windowVariants[0] : tex,
        emissiveMap: i === 3 ? textures.windowVariants[0] : tex,
        emissive: new THREE.Color(i === 1 ? 0xd8ecff : 0xffc680),
        emissiveIntensity: i === 3 ? 0.46 : 0.72,
        roughness: 0.32,
        // The pane is a single-sided PlaneGeometry. Walls on the 'z' axis
        // rotate their window group by ±90°, which flips the plane's normal
        // away from the camera on roughly half of all facades — those windows
        // were being back-face culled and rendered as pure black holes. Glass
        // has no meaningful "back", so render both faces.
        side: THREE.DoubleSide,
      })
  );

  const fineGroups: THREE.Group[] = [];

  // Shared material set handed to every archetype
  // Rooftop clutter materials: corrugated tin (blue-grey and rusted variants
  // share this slot; the rust comes from the frame parts), rusted angle iron,
  // and a laundry cloth.
  const sheetMat = new THREE.MeshStandardMaterial({
    color: 0x525b66,
    roughness: 0.7,
    metalness: 0.32,
  });
  const rustMat = new THREE.MeshStandardMaterial({
    color: 0x6b3a24,
    roughness: 0.88,
    metalness: 0.18,
  });
  const laundryMat = new THREE.MeshStandardMaterial({
    color: 0xd8d2c4,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });

  const kit = buildFacadeKit(textures.windowVariants, kitWinTex);
  const collector = new InstanceCollector();
  const kitMats = (keys: PartKey[]) =>
    keys.map((k) => kit.get(k)?.mat).filter((m): m is THREE.Material => !!m);

  const SIGN_KEYS: PartKey[] = Array.from({ length: 14 }, (_, i) => `sign${i}` as PartKey);
  const VSIGN_KEYS: PartKey[] = Array.from({ length: 8 }, (_, i) => `vsign${i}` as PartKey);

  // Concrete/roof-slab finishes: light cast concrete, warm sand, cool grey,
  // weathered MC concrete and dark slate. Roof slabs are what the elevated
  // camera sees most of, so varying them changes the whole skyline's read.
  const concretePool: THREE.Material[] = [
    fineConcreteMat,
    fineConcreteWarmMat,
    fineConcreteCoolMat,
    fineMcConcreteMat,
    fineMcBlueMat,
  ];

  const blockMats: BlockMaterialSet = {
    wall: fineWallMat,
    wallAlt: finePlasterMat,
    // Every block draws its wall sheet from the full palette, so a street is a
    // mix of brick, plaster, mosaic and concrete instead of one repeated brick.
    wallSheets: wallPalette,
    concreteSheets: concretePool,
    concrete: fineConcreteMat,
    glass: fineWindowMats,
    cage: fineCageMat,
    ac: fineAcMat,
    steel: fineSteelMat,
    wood: roofTimberMat,
    sign: kitMats(SIGN_KEYS),
    vsign: kitMats(VSIGN_KEYS),
    awning: kitMats(['awningRed', 'awningBlue', 'awningGreen', 'awningAmber']),
    roof: roofTileMat,
    tank: fineSteelMat,
    cloth: [laundryMat],
    sheet: sheetMat,
    rust: rustMat,
    laundry: laundryMat,
    planter: finePlantMat,
  };

  // Fewer, better blocks. 238 repeated shells read as a container yard; 72
  // hand-built blocks packed shoulder to shoulder read as a neighbourhood, and
  // every one of them gets its own footprint, storey count, wall family and roof.
  const bands = [
    {
      label: 'low',
      heightRange: [9, 16] as [number, number],
      widthRange: [4.2, 7.2] as [number, number],
      depthRange: [4.2, 7.2] as [number, number],
      count: 26,
      roofRatio: 0.62,
      minDist: 24,
      maxDist: 44,
      fine: true,
      tint: 0x2a2724,
      emissive: 0xc07d42,
    },
    {
      label: 'mid',
      heightRange: [15, 27] as [number, number],
      widthRange: [5, 8.4] as [number, number],
      depthRange: [5, 8.4] as [number, number],
      count: 30,
      roofRatio: 0.28,
      minDist: 32,
      maxDist: 64,
      fine: true,
      tint: 0x242326,
      emissive: 0xa8693a,
    },
    {
      label: 'tall',
      heightRange: [26, 44] as [number, number],
      widthRange: [6, 9.5] as [number, number],
      depthRange: [6, 9.5] as [number, number],
      count: 16,
      roofRatio: 0,
      minDist: 50,
      maxDist: 88,
      fine: true,
      tint: 0x202329,
      emissive: 0x6f88b8,
    },
    {
      // Distant skyline: silhouettes only, out where a window cage is sub-pixel
      label: 'far',
      heightRange: [18, 52] as [number, number],
      widthRange: [7, 12] as [number, number],
      depthRange: [7, 12] as [number, number],
      count: 34,
      roofRatio: 0,
      minDist: 84,
      maxDist: 142,
      fine: false,
      tint: 0x202329,
      emissive: 0x6f88b8,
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

  interface BoxRecord { x: number; z: number; hw: number; hd: number; h: number }
  const placedBoxes: BoxRecord[] = [];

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

  // ---- Corridor-block streets -------------------------------------------
  // Long open-corridor blocks are laid along the tangent of each ring, so they
  // form continuous street walls instead of standing as separate towers. This
  // is what turns a scatter of buildings into a street.
  {
    const streetRings = [30, 42, 55, 70, 86];
    for (let ri = 0; ri < streetRings.length; ri++) {
      const ringR = streetRings[ri];
      const circumference = Math.PI * 2 * ringR;
      // Each block is ~16-22 m long plus a 2-4 m gap
      const blockLen = 15 + rnd() * 6;
      const slotCount = Math.max(6, Math.round(circumference / (blockLen + 3.2)));

      for (let i = 0; i < slotCount; i++) {
        const baseAngle = (i / slotCount) * Math.PI * 2;
        const angle = baseAngle + (rnd() - 0.5) * 0.06;
        const px = Math.cos(angle) * ringR;
        const pz = Math.sin(angle) * ringR;

        // Keep the diorama terrace clear
        if (Math.abs(px) < KEEP_OUT_X + blockLen * 0.42 &&
            Math.abs(pz) < KEEP_OUT_Z + blockLen * 0.42) {
          continue;
        }

        const len = blockLen + (rnd() - 0.5) * 4;
        const dep = 7 + rnd() * 1.8;
        const floors = 4 + Math.floor(rnd() * 4);
        const fh = 2.7;

        // Overlap test against everything already placed
        const halfAlong = Math.abs(Math.cos(angle)) * len * 0.5 + Math.abs(Math.sin(angle)) * dep * 0.5;
        const halfAcross = Math.abs(Math.sin(angle)) * len * 0.5 + Math.abs(Math.cos(angle)) * dep * 0.5;
        let blocked = false;
        for (let bi = 0; bi < placedBoxes.length; bi++) {
          const b = placedBoxes[bi];
          if (Math.abs(b.x - px) < b.hw + halfAlong + 0.6 &&
              Math.abs(b.z - pz) < b.hd + halfAcross + 0.6) {
            blocked = true;
            break;
          }
        }
        if (blocked) continue;

        const block = buildCorridorBlock(
          {
            x: px,
            z: pz,
            baseY: GROUND_Y,
            // Facade (corridor side) turned inward, long axis along the tangent.
            // Local +Z is the facade, so it must point at the origin.
            yaw: Math.atan2(-px, -pz),
            seed: Math.floor(rnd() * 99999),
            mats: blockMats,
          },
          { length: len, depth: dep, floors, floorHeight: fh }
        );
        fineGroups.push(block);
        placedBoxes.push({ x: px, z: pz, hw: halfAlong, hd: halfAcross, h: floors * fh });
        total += 1;
        detailed += 1;
      }
    }
  }

  // Near blocks are bucketed by wall family so each family becomes one
  // InstancedMesh; far blocks stay bucketed by height band.
  // Sized from the data, not hard-coded: the band list grew from 3 to 4 entries
  // and a literal [[],[],[]] silently left simpleBuckets[3] undefined.
  const detailBuckets: THREE.Matrix4[][] = [[], [], []];
  // Far blocks get three material variants (cool glass, warm sodium, teal) so
  // the distant skyline is not 34 copies of one blue-grey box.
  const FAR_VARIANTS = [
    { tint: 0x1a1c22, emissive: 0x5c6f96 },
    { tint: 0x221b17, emissive: 0x8a5830 },
    { tint: 0x1c2224, emissive: 0x6f8f8f },
  ];
  const simpleBuckets: THREE.Matrix4[][][] = bands.map(() =>
    FAR_VARIANTS.map(() => [] as THREE.Matrix4[])
  );

  for (let bandIdx = 0; bandIdx < bands.length; bandIdx++) {
    const band = bands[bandIdx];
    let placed = 0;
    let guard = 0;

    while (placed < band.count && guard < band.count * 40) {
      guard += 1;

      const ringSpan = band.maxDist - band.minDist;
      const ringCount = 6;
      const ringIdx = Math.floor(rnd() * ringCount);
      const radius = band.minDist + (ringIdx + 0.35) * (ringSpan / ringCount) + (rnd() - 0.5) * 4;
      // Slot pitch ~ one block wide, so neighbours nearly touch
      const slots = Math.max(10, Math.round((Math.PI * 2 * radius) / 8.5));
      const slot = Math.floor(rnd() * slots);
      const angle = ((slot + (rnd() - 0.5) * 0.5) / slots) * Math.PI * 2;
      const px = Math.cos(angle) * radius;
      const pz = Math.sin(angle) * radius;

      if (Math.abs(px) < KEEP_OUT_X + band.widthRange[0] * 0.5 &&
          Math.abs(pz) < KEEP_OUT_Z + band.depthRange[0] * 0.5) {
        continue;
      }

      const w = band.widthRange[0] + rnd() * (band.widthRange[1] - band.widthRange[0]);
      const d = band.depthRange[0] + rnd() * (band.depthRange[1] - band.depthRange[0]);
      const h = band.heightRange[0] + rnd() * (band.heightRange[1] - band.heightRange[0]);
      // Face the diorama: arcade, balcony and shopfront all live on local +Z, and
      // from the hero camera you only ever see the inward-facing side.
      const yaw = Math.atan2(-px, -pz) + (rnd() - 0.5) * 0.12;

      // Reject overlaps with a small tolerance. Axis-aligned test is
      // conservative (ignores yaw) but that only ever adds clearance, and it is
      // what stops the dense packing from turning into interpenetrating boxes.
      const gap = 0.5;
      let blocked = false;
      for (let bi = 0; bi < placedBoxes.length; bi++) {
        const b = placedBoxes[bi];
        // Footprint overlap only: two blocks of different height must not share
        // ground either. An earlier version gated this on height similarity,
        // which let short and tall blocks interpenetrate.
        if (Math.abs(b.x - px) < b.hw + w * 0.5 + gap &&
            Math.abs(b.z - pz) < b.hd + d * 0.5 + gap) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;

      bodyPos.set(px, GROUND_Y, pz);
      bodyQuat.setFromEuler(new THREE.Euler(0, yaw, 0));
      bodyScale.set(w, h, d);
      bodyMatrix.compose(bodyPos, bodyQuat, bodyScale);
      anchor.compose(bodyPos, bodyQuat, new THREE.Vector3(1, 1, 1));

      const isDetailed = band.fine;
      const isFine = band.fine;

      if (isFine) {
        // Full generative block, merged later
        // Cap the aspect ratio: a 5 m footprint with 22 m of height reads as a
        // chopstick, which real residential stock never does.
        const maxFloors = Math.max(2, Math.round(Math.max(w, d) * 0.95));
        const floors = Math.max(2, Math.min(Math.round(h / 2.9), maxFloors));
        const floorH = h / floors;
        const usePitched = rnd() < band.roofRatio;
        const place = {
          x: px,
          z: pz,
          baseY: GROUND_Y,
          yaw,
          seed: Math.floor(rnd() * 99999),
          mats: blockMats,
        };
        const bw = Math.max(3.2, w * 0.94);
        const bd = Math.max(3.2, d * 0.94);
        const kind = rnd();

        // Named archetypes first: a street of shop-houses and stair-core
        // walk-ups reads as a neighbourhood, while a uniform generated grid
        // reads as scenery no matter how detailed each cell is.
        let block: THREE.Group;
        if (kind < 0.28 && floors >= 2) {
          block = buildShopHouse(place, { width: bw, depth: bd, floors, floorHeight: floorH });
        } else if (kind < 0.54 && floors >= 3) {
          block = buildStairCoreBlock(place, { width: bw, depth: bd, floors, floorHeight: floorH });
        } else if (kind < 0.76 && floors >= 5) {
          block = buildBayTowerBlock(place, { width: bw, depth: bd, floors, floorHeight: floorH });
        } else {
          const aptConcreteMat = concretePool[Math.floor(rnd() * concretePool.length)];
          block = buildApartmentBlock({
            x: px,
            z: pz,
            baseY: GROUND_Y,
            width: bw,
            depth: bd,
            floors,
            floorHeight: floorH,
            wallMat: wallPalette[Math.floor(rnd() * wallPalette.length)],
            tiledRoof: usePitched
              ? {
                  tileMat: roofTileMat,
                  timberMat: roofTimberMat,
                  snowMat: roofSnowMat,
                  snowCaps: [],
                  ridgeHeight: Math.max(0.9, Math.min(w, d) * 0.34),
                }
              : undefined,
            concreteMat: aptConcreteMat,
            windowMaterials: fineWindowMats,
            cageBarMat: fineCageMat,
            potMat: finePotMat,
            plantMat: finePlantMat,
            acMat: fineAcMat,
            darkSteelMat: fineSteelMat,
            laundryColors: LAUNDRY_COLORS,
            revealMat: fineRevealMat,
            faces: ['front', 'back', 'left', 'right'],
            cageDensity: 0.7,
            acDensity: 0.32,
            rooftop: true,
            seed: Math.floor(rnd() * 9999),
          });
          block.rotation.y = yaw;

          // buildApartmentBlock owns a parapet + tank but no clutter. The other
          // two archetypes get rooftop props, so without this a quarter of the
          // fine blocks had bare brown roofs next to busy ones.
          const clutter = new THREE.Group();
          decorateRooftop(clutter, {
            width: bw,
            depth: bd,
            roofY: floors * floorH,
            seed: place.seed + 41,
            density: usePitched ? 0.25 + rnd() * 0.25 : 0.45 + rnd() * 0.4,
            mats: {
              sheet: sheetMat,
              rust: rustMat,
              tank: fineSteelMat,
              wood: roofTimberMat,
              cloth: laundryMat,
              steel: fineSteelMat,
              concrete: aptConcreteMat,
              lit: fineWindowMats[0],
              billboard: blockMats.sign,
              planter: finePlantMat,
            },
          });
          // buildApartmentBlock bakes world coordinates into its meshes and the
          // caller only sets group.rotation — parenting to it would rotate the
          // clutter twice. Push it as its own group with the same world frame.
          clutter.rotation.y = yaw;
          clutter.position.set(px, GROUND_Y, pz);
          fineGroups.push(clutter);
        }
        fineGroups.push(block);
        detailed += 1;
      } else if (isDetailed) {
        detailBuckets[Math.floor(rnd() * 3)].push(bodyMatrix.clone());
        detailed += 1;
      } else {
        simpleBuckets[bandIdx][Math.floor(rnd() * FAR_VARIANTS.length)].push(bodyMatrix.clone());
      }
      placedBoxes.push({ x: px, z: pz, hw: w * 0.5, hd: d * 0.5, h });
      placed += 1;
      total += 1;

      // Fine blocks already own their roof, facade and signage: skip the kit
      if (isFine) continue;

      // ---- Roof STRUCTURE (instanced bands) -------------------------------
      // The shell geometry is unit-height, so a roof detail baked into it would
      // scale with storey count. These are placed in world coordinates at real
      // dimensions: a 2.5 m stairwell stays a 2.5 m stairwell on a 4- or 12-storey
      // block. This is what turns a flat slab roof into a readable silhouette.
      const pitched = rnd() < band.roofRatio;
      if (!pitched) {
        // Parapet on all four sides, stretched to each edge. The built-in notch
        // gives the access gap a real parapet has.
        const parapetH = 0.62 + rnd() * 0.22;
        for (const side of [0, 1, 2, 3]) {
          const edgeX = side === 0 ? w * 0.5 : side === 1 ? -w * 0.5 : 0;
          const edgeZ = side === 2 ? d * 0.5 : side === 3 ? -d * 0.5 : 0;
          const alongX = side < 2;
          worldVec.set(px + edgeX, GROUND_Y + h, pz + edgeZ);
          partQuat.setFromEuler(euler.set(0, alongX ? Math.PI * 0.5 : 0, 0));
          const run = alongX ? d : w;
          partMatrix.compose(worldVec, partQuat, partScale.set(run, parapetH, 1));
          collector.add('roofParapet', partMatrix);
        }

        // Stair penthouse: one per block, offset from centre. Height fixed in
        // world units — never scaled with the building.
        if (rnd() < (isDetailed ? 0.85 : 0.5)) {
          const sx = (rnd() - 0.5) * w * 0.35;
          const sz = (rnd() - 0.5) * d * 0.35;
          partQuat.copy(bodyQuat);
          partMatrix.compose(
            new THREE.Vector3(px + sx, GROUND_Y + h, pz + sz),
            partQuat,
            partScale.set(1, 0.85 + rnd() * 0.35, 1)
          );
          collector.add('roofStair', partMatrix);
        }
      }

      // ---- Roof (only for the instanced bands; fine blocks own their roof) --
      if (pitched) {
        partQuat.copy(bodyQuat);
        partMatrix.compose(
          new THREE.Vector3(px, GROUND_Y + h - 0.15, pz),
          partQuat,
          new THREE.Vector3(w * 1.22, Math.min(w, d) * 0.38, d * 1.22)
        );
        collector.add('roof', partMatrix);
      } else {
        // Far blocks used to get nothing: roofRatio 0 and not detailed meant
        // a bare box against the sky. Even a distant silhouette needs a tank or
        // two to stop the skyline reading as a row of shipping containers.
        const tankCount = isDetailed ? 1 : (rnd() < 0.65 ? 1 : 0);
        for (let ti = 0; ti < tankCount; ti++) {
          worldVec.set((rnd() - 0.5) * w * 0.5, h, (rnd() - 0.5) * d * 0.5).applyMatrix4(anchor);
          partMatrix.compose(worldVec, bodyQuat, partScale.set(1.7, 1.9, 1.7));
          collector.add('tank', partMatrix);
        }
      }

      // ---- Shopfront sign + lanterns -------------------------------------
      if (rnd() < 0.7) {
        const signKey = SIGN_KEYS[Math.floor(rnd() * SIGN_KEYS.length)];
        const signW = Math.min(5.6, w * 0.8);
        const signY = Math.min(3.4, h * 0.3);
        worldVec.set(0, signY, d * 0.5 + 0.08).applyMatrix4(anchor);
        partQuat.setFromEuler(euler.set(0, yaw, 0));
        partMatrix.compose(worldVec, partQuat, partScale.set(signW, signW * 0.32, 1));
        collector.add(signKey, partMatrix);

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

            worldVec.set(bx, fy, faceZ).applyMatrix4(anchor);
            partMatrix.compose(worldVec, partQuat, partScale.set(winW, winH, 0.3));
            collector.add('reveal', partMatrix);

            worldVec.set(bx, fy, faceZ - sideSign * 0.27).applyMatrix4(anchor);
            partMatrix.compose(worldVec, partQuat, partScale.set(winW * 0.92, winH * 0.92, 1));
            const roll = rnd();
            const glassKey: PartKey = roll < 0.4 ? 'glassLit0' : roll < 0.8 ? 'glassLit1' : 'glassDim';
            collector.add(glassKey, partMatrix);

            if (rnd() < 0.62) {
              worldVec.set(bx, fy, faceZ).applyMatrix4(anchor);
              partMatrix.compose(worldVec, partQuat, partScale.set(winW * 1.08, winH * 1.04, 0.55));
              collector.add('cage', partMatrix);
            }

            if (rnd() < 0.32) {
              worldVec.set(bx + winW * 0.78, fy - winH * 0.6, faceZ + sideSign * 0.2).applyMatrix4(anchor);
              partMatrix.compose(worldVec, partQuat, partScale.set(0.95, 1.15, 1.15));
              collector.add('ac', partMatrix);
            }
          }
        }

        if (f % 2 === 1) {
          worldVec.set(0, fy - floorH * 0.42, d * 0.5 + 0.4).applyMatrix4(anchor);
          partQuat.setFromEuler(euler.set(0, yaw, 0));
          partMatrix.compose(worldVec, partQuat, partScale.set(w * 0.5, 1, 1));
          collector.add('balcony', partMatrix);
        }
      }

      if (rnd() < 0.5) {
        worldVec.set(0, 3.1, d * 0.5).applyMatrix4(anchor);
        partQuat.setFromEuler(euler.set(0, yaw, 0));
        partMatrix.compose(worldVec, partQuat, partScale.set(w * 0.78, 1, 1.5));
        collector.add(rnd() < 0.5 ? 'awningRed' : 'awningBlue', partMatrix);
      }

      // Downpipes running the full facade — the single strongest "this is a
      // lived-in old building" cue from a distance. One per block, on a random
      // edge, scaled to the building height.
      if (rnd() < 0.72) {
        const pipeSide = rnd() < 0.5 ? -1 : 1;
        const pipeZ = pipeSide * (d * 0.5 + 0.07);
        worldVec.set(w * 0.42, h * 0.5, pipeZ).applyMatrix4(anchor);
        partQuat.setFromEuler(euler.set(0, yaw, 0));
        partMatrix.compose(worldVec, partQuat, partScale.set(1, h, 1));
        collector.add('conduit', partMatrix);
      }
    }
  }

  // ---- Emit body meshes --------------------------------------------------
  detailBuckets.forEach((mats, i) => {
    if (mats.length === 0) return;
    const mesh = new THREE.InstancedMesh(blockGeo, wallMats[i], mats.length);
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    mats.forEach((m, k) => mesh.setMatrixAt(k, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    group.add(mesh);
  });

  simpleBuckets.forEach((variants) => {
    variants.forEach((mats, v) => {
      if (mats.length === 0) return;
      const fv = FAR_VARIANTS[v];
      const mesh = new THREE.InstancedMesh(blockGeo, makeFarMaterial(fv.tint, fv.emissive), mats.length);
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      mats.forEach((m, k) => mesh.setMatrixAt(k, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      group.add(mesh);
    });
  });

  // Merge ALL fine blocks into one batch, not one batch per block. They share
  // the same handful of materials, so per-block merging left ~400 draw calls on
  // the table; batching them together collapses the whole inner ring to roughly
  // the material count.
  if (fineGroups.length > 0) {
    const allFine = new THREE.Group();
    for (const fine of fineGroups) allFine.add(fine);
    group.add(mergeStaticGroup(allFine));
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
