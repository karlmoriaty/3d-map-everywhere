# Architecture

## Build pipeline

The root script `scripts/build.mjs` collects ten independent projects into one static site:

1. **Scan** every valid slug directory under `maps/`.
2. **Validate** each `map.json`: required fields, date format, views, image filenames, and image existence.
3. **Build each map** by running `npm run build` inside its own directory — not via `npm --workspace`, because FAT32 drives cannot create workspace symlinks.
4. **Stage**: map build → `dist/play/<slug>/`; images → `dist/media/<slug>/`.
5. **Render the gallery** from `site/index.html` plus `renderGallery()`.
6. **Publish atomically** using rename with rollback.

## Dependency matrix

| Map | Build dependencies |
| :--- | :--- |
| Kyoto Street | three, vite |
| Chongqing My Hometown | three, typescript, vite, vite-plugin-singlefile |
| Naruto Uzumaki House | none — Node built-ins |
| Merry Christmas | three, spark, gltf-transform, meshoptimizer, sharp, playwright-core, vite |
| Atlantis Resort | three, three-mesh-bvh, vite |
| Konoha Night Festival | three, vite |
| Ordinary Alley | three, vite |
| Cologne / Great Miracle / Neon After Hours | none — single-file HTML |

## Rendering families

**Three.js based (9)** — standard WebGLRenderer for seven, Gaussian splatting (SparkJS) for Merry Christmas, three maps with Three.js inlined into a single file.

**Raw WebGL 2 (1)** — Neon After Hours uses no library at all. Geometry, textures, glyphs, and audio are generated in code.

## Procedural generation

- **Canvas2D textures** — Kyoto Street and Chongqing
- **GLSL shaders** — raindrop ripples, wet surfaces, water, neon reflections
- **Web Audio synthesis** — Merry Christmas sounds, Chongqing soundscape
- **Code modelling** — Naruto's voxels, Neon After Hours' street, Cologne's stone detail

Real assets are limited to Gaussian splat models, Draco-compressed characters, OSM geodata, and Wikimedia photographs. See [Assets & Licensing](/reference/licensing).

## Zero external dependencies

Verified on 2026-12-06: all ten maps make **zero external requests**.

| Category | Status |
| :--- | :--- |
| CDN / jsDelivr / unpkg | 0 |
| Google Fonts | 0 (system font stacks) |
| Online map tiles | 0 (OSM data shipped with the site) |
| External images / audio | 0 |

## Known trade-offs

**Cross-chunk tree-shaking**: Rollup can delete assignments in a library constructor when that library lands in a separate chunk and side-effect analysis cannot see reads elsewhere. Merry Christmas disables `manualChunks` and ships one 3.5 MB chunk as a result. See the [FAQ](/reference/faq).

**FAT32**: the root build script runs `npm run build` per map directory rather than using `npm --workspace`.

::: tip
For the full `map.json` field contract, see [map.json Contract](/reference/mapjson).
:::
