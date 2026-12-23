# Third-party notices — ordinary-alley renderer & textures

The district's realistic render path ports techniques and material maps from six
Minecraft Java shader / resource projects. Only the projects below whose licences
permit reuse are included; the others were studied as visual reference only (see
the last section).

## Photon — https://github.com/djefrey/photon

- Licence: custom non-MIT (see `PHOTON_LICENSE.txt`); modification and redistribution
  are permitted with the notice kept, commercial sale is not.
- Used in `engine/GTAO.js`: screen-space ground-truth ambient occlusion (depth-reconstructed
  view position, half-resolution horizon slice/tap march) adapted to three.js and run in
  `pipeline.js` before the composite pass.

## Orion — https://github.com/Oreek/Orion

- Licence: MIT, Copyright (c) 2026 Orion Shaders (see `ORION_LICENSE.txt`).
- Used in `engine/DOF.js`: depth-difference circle of confusion plus a 16-tap golden-angle
  disc with luminance weighting (adapted from `final.fsh` `getDoF`), restructured as a
  half-resolution blur and a full-resolution compose pass with automatic centre focus and
  a focus dead-zone.

## Ultra-Water — https://github.com/IanCadle/Ultra-Water

- Licence: MIT, Copyright (c) 2026 Humpalumps (see `ULTRA_WATER_LICENSE.txt`).
- Used in `engine/PostFX.js` (HDR bloom chain, metered auto exposure, AgX composite,
  dithering), `engine/fullscreen.js`, `scene/atmosphere.js` (Bruneton/Hillaire atmosphere
  LUTs) and `scene/sky.js` (Hillaire 2020 sky + cloud layer baked into a mipmapped HDR
  cube; shared with `maps/atlantis-resort`). Adapted for this district: matte town-ground
  lower hemisphere instead of sea, moon disc/halo, star field, night ground fill, and
  fog colour driven by the baked sky.
- `PostFX.js` also carries the `hash33` hash (Dave Hoskins, MIT) and the AgX tone-map
  approximation from three.js (MIT).

## xsrealism + xsrealism-pbr — https://github.com/darkyboys/xsrealism, https://github.com/darkyboys/xsrealism-pbr

- Licence: MIT, Copyright (c) 2025 darkyboys (see `XSREALISM_LICENSE.txt`).
- Source of the albedo textures and their OptiFine/LabPBR normal and specular maps in
  `public/textures` (originals are 1024–2048 px):
  - `roof-*` ← `deepslate_tiles` / `deepslate_tiles_n` / `deepslate_s` (re-graded to slate blue-grey clay tiles)
  - `paving-*` ← `stone_bricks` / `stone_bricks_n` / `stone_bricks_s` (bluestone paving)
  - `plaster-*` ← `stone` (re-graded to ivory limewash) / `stone_n`
  - `wood-*` ← `dark_oak_planks` / `dark_oak_planks_n` / `dark_oak_planks_s`
  - `stone-*`, `cobble-*` ← `stone`, `cobblestone` and their normal maps
  - `grass-*` ← `grass_block_top` / `grass_block_top_n` / `grass_block_top_s`

## demon-nation-realism-512x — https://github.com/goblimos/demon-nation-realism-512x

- Licence: MIT, Copyright (c) 2025 darkyboys (see `DEMON_NATION_LICENSE.txt`).
- Source of `leaves.png`, `leaves-blossom.png` (alpha-cutout `oak_leaves` /
  `mangrove_leaves`, mapped onto the foliage clusters and the heart tree) and
  `bark-albedo.jpg` (`dark_oak_log`, mapped onto trunks and branches).

Textures are downscaled to 512 px and re-encoded (JPEG / paletted PNG) for web delivery;
pack tick marks are steel-blue re-grades computed in linear light. Roughness maps are
produced by inverting the packs' specular/smoothness channel; height maps were inspected
but parallax occlusion mapping is not applied at this map's viewing distances.

## Reference only — not included

- `jasonjgardner/jg-rtx` (CC BY-NC-SA 4.0) and
  `Minecraft-Radiance/Shaderpack-Vanilla-PT` (GPL-3.0) were reviewed for technique and
  look direction only; their licences are incompatible with copying code or assets into
  this MIT project.
