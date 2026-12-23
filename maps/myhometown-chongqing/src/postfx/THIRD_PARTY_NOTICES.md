# Third-party notices — Chongqing realism upgrade

This map ports rendering techniques and material maps from Minecraft Java shader /
resource projects into the 1:150 Chongqing diorama. Only projects whose licences allow
reuse are included.

## Photon — https://github.com/djefrey/photon

- Licence: custom non-MIT (see `PHOTON_LICENSE.txt`); modification and redistribution
  permitted with the notice kept, commercial sale not.
- `engine/GTAO.ts`: screen-space ground-truth ambient occlusion (depth-reconstructed
  view position, half-resolution horizon slice/tap march) adapted to three.js and run
  inside `RealismPost.ts` (`RealismPass`) on the composer's scene depth attachment.

## Orion — https://github.com/Oreek/Orion

- Licence: MIT, Copyright (c) 2026 Orion Shaders (see `ORION_LICENSE.txt`).
- `engine/DOF.ts`: depth-difference circle of confusion plus a 16-tap golden-angle disc
  with luminance weighting (adapted from `final.fsh` `getDoF`), restructured as a
  half-resolution blur and full-resolution compose pass with automatic centre focus and
  a focus dead-zone. Extended here with an optional AO multiply in the compose pass and
  a direct output target so it can share `RealismPass` with GTAO.

## Ultra-Water — https://github.com/IanCadle/Ultra-Water

- Licence: MIT, Copyright (c) 2026 Humpalumps (see `ULTRA_WATER_LICENSE.txt`).
- `engine/fullscreen.ts`: shared fullscreen-triangle geometry and GLSL3 raw-pass helper.

## xsrealism + xsrealism-pbr — https://github.com/darkyboys/xsrealism, https://github.com/darkyboys/xsrealism-pbr

- Licence: MIT, Copyright (c) 2025 darkyboys (see `XSREALISM_LICENSE.txt`).
- Source of the albedo, normal and OptiFine/LabPBR specular maps processed into
  `public/tex-mc/` (originals are 1024–2048 px):
  - `brick-*` ← `bricks` / `bricks_n` / `bricks_s` (red brick facades and subway vault)
  - `retaining-*` ← `mossy_cobblestone` / `mossy_cobblestone_n` (青苔堡坎 retaining walls,
    re-graded to damp warm ashlar with moss)
  - `bluestone-*` ← `stone_bricks` / `stone_bricks_n` / `stone_bricks_s` (青石板 stairs & paving)
  - `timber-*` ← `spruce_planks` / `spruce_planks_n` (diaojiaolou shopfronts & beams, darkened)
  - `walnut-*` ← `dark_oak_planks` / `dark_oak_planks_n` / `dark_oak_planks_s` (plinth)
  - `concrete-*` ← `stone` / `stone_n` (re-graded cool weathered concrete)

## demon-nation-realism-512x — https://github.com/goblimos/demon-nation-realism-512x

- Licence: MIT, Copyright (c) 2025 darkyboys (see `DEMON_NATION_LICENSE.txt`).
- `public/tex-mc/leaves.png`: alpha-cutout `mangrove_leaves`, lifted to a pale sage so the
  banyan trees' per-instance green shading tints the photographic leaf silhouettes
  (used by the hero banyans and the potted street plants).

## Reference only — not included

- `jasonjgardner/jg-rtx` (CC BY-NC-SA 4.0) and
  `Minecraft-Radiance/Shaderpack-Vanilla-PT` (GPL-3.0) were reviewed for technique only;
  their licences are incompatible with copying code or assets into this MIT project.

Textures are downscaled to 1024 px albedo/normal and 512 px roughness maps, re-encoded
for web delivery; roughness maps invert the packs' specular/smoothness channel.
