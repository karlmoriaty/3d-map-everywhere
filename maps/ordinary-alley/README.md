# 南后街 · Nanhou Street — A Walk Through the Lanes

> Copyright © 2026 karlmoriaty · [GitHub](https://github.com/karlmoriaty) · [Portfolio repository](https://github.com/karlmoriaty/3d-map-everywhere)

An interactive 3D cultural guide to Nanhou Street in Fuzhou's Three Lanes and Seven Alleys (Sanfang Qixiang), built on real OpenStreetMap street and building footprints with Three.js. White walls, tiled roofs, window tracery, gables, and trees are stylised models — not photographic panoramas and not survey-grade reconstructions.

Live demo: <https://karlmoriaty.github.io/3d-map-everywhere/play/ordinary-alley/>

## Original prompt (Chinese)

> 根据网上的地图，实现一个3D的三坊七巷旅游全景图，要求可以交互、滚轮缩放，点击某个地点后，可以自动飞过去。

## Highlights

- Real OpenStreetMap street and building footprints: 901 buildings, 107 road segments, 294 courtyard holes, and 20 guide locations.
- A 3D diorama of white-walled, dark-tiled courtyard houses: roads, water, parks, courtyards, saddle gables, roof ridges, window tracery, trees, and street lamps build a readable neighbourhood hierarchy.
- Left-drag to rotate, right-drag to pan, scroll to zoom; clicking a place label or an entry in the left index flies the camera there smoothly.
- Place search, filters for former residences / cultural sites / lanes, 3D and top-down views, face north, label visibility, and day/night switching.
- A five-stop aerial tour you can pause, resume, skip to the next stop, or end; touch controls on mobile.
- Approximate coordinates are labelled "indicative position", and the page keeps the © OpenStreetMap contributors notice and an ODbL licence entry.

## Gallery

![Heart tree, white walls and dark tiles in daylight](./images/cover.jpg?v=6)
![Daytime aerial view of the lanes](./images/detail-aerial.jpg?v=6)
![Top-down view of bluestone lanes and tiled roofs](./images/detail-topdown.jpg?v=6)
![Moonlit heart tree with glowing windows and lanterns](./images/detail-night.jpg?v=6)
![Night lanes lit by warm windows and lanterns](./images/detail-night-lanes.jpg?v=6)
![Nanhou Street paifang archway with pedestrians](./images/detail-arch.jpg?v=6)

## Stack

| Dependency | Version | Purpose |
| --- | --- | --- |
| Three.js | 0.180.x | 3D scene, building modelling, orbit camera, label projection |
| Vite | 6.x | Dev server and static build |
| TypeScript / CSS | ES modules | Guide interaction, responsive UI, procedural materials |

## Running and deploying

Node.js 20.19+ or 22.12+ required.

```sh
npm install
npm run dev
```

Use the local address the terminal prints. If the port is taken, Vite picks the next one automatically.

```sh
npm run build
npm run preview
```

`dist/` can be deployed to the root of any static host. Map data, procedurally generated materials, and icons ship with the project; at runtime there is no third-party map API, online font, or API key. The first dependency install needs a network connection.

GitHub Pages serves the committed `dist/` directly:

```sh
npm ci
npm run build
```

Alternatively run `python3 -m http.server 8123` from the repository root and open `/sanfang-qixiang-atlas/dist/`, or use `npm run preview` to inspect the build output.

## Interaction

- Left-drag to rotate, right-drag to pan, scroll or toolbar to zoom; touch supports one-finger rotate and two-finger zoom and pan.
- Click a map label or a place in the index to fly the camera there and open its description.
- Search by name, lane, address, or description text; filter by former residence, cultural site, or lane.
- 3D / top-down view, face north, reset panorama, label visibility, and day/night switching.
- The five-stop aerial tour supports pause, resume, next stop, and end; dragging the map pauses it.
- With the map focused, arrow keys pan, `+` / `-` zoom, `Home` resets the panorama; `/` focuses search, `Esc` closes the detail panel.
- Adapts to desktop, portrait phones, and short landscape screens, and respects the system's reduced-motion preference.

## Data and accuracy

WGS84 coordinates are used. The block origin is `[119.2916, 26.085]`; scene x runs east and z runs south, in metres. The 901 building footprints, 107 road segments, and 294 courtyard holes come from a saved OSM snapshot; the 20 guide locations each carry per-point sources and accuracy flags.

Xiaohuanglou, Ermai Shuwu, and Guangluyintai use approximate positions near their respective street segments and are marked "indicative position" in the detail panel. The dashed route shows visiting order, not on-the-ground walking directions. Building heights, roof forms, and ornament are not survey data.

Full sources and licences are in [sources.md](sources.md). Map data © OpenStreetMap contributors, under ODbL.

Verified: `npm run build`, production static asset loading, desktop / portrait / short-landscape layouts, scroll zoom, drag rotate, search and filtering, click-to-fly, top-down and day/night switching, and aerial-tour controls.

## Structure

- `src/main.ts`: guide UI, camera flights, interaction, route and label projection.
- `src/district.ts`: building footprint modelling, courtyards, roofs, instanced ornament, and roads.
- `src/style.css`: responsive layout and visual styling.
- `public/data/map.geojson`, `places.json`: map data deployed with the site.
- `public/data/osm-source.xml`, `prepare_map.py`: raw data and conversion script.
- `dist/`: the static build used by GitHub Pages.

Regenerate the GeoJSON with `python public/data/prepare_map.py`. After changing the map extent, update the source document and the counts in this README.

## Realism rendering and asset port

The scene uses an HDR realism pipeline: `src/ultra/pipeline.js` renders to an HDR MSAA target with a depth texture, then runs GTAO (ported from the Photon Minecraft shaderpack), depth of field (Orion) and AgX tone mapping with bloom (Ultra-Water engine). A baked Hillaire atmosphere cube drives the sky, fog and image-based lighting; the night theme switches to a moonlit sky with lantern and window glow plus warm street lights along Nanhou Street.

Materials are PBR sets built from Minecraft Java packs at 1024 px: xsrealism / xsrealism-pbr supply the albedo, normal and specular maps, reworked into weathered lime plaster (rain streaks, lichen), clay tiles (per-tile tone shifts, moss), bluestone paving (damp and moss in the joints), timber, stone, foliage and bark; 1024 px leaf atlases from xsrealism replace the lower-resolution foliage. Buildings add tile coping along the curved saddle walls, per-roof clay tints, damp plinth and eave grime gradients in vertex colour, timber lattice windows with timber sills, plus shop banners, potted shrubs and stone benches along Nanhou Street.

Third-party sources and licences are listed in `src/ultra/THIRD_PARTY_NOTICES.md` (Photon, Orion, Ultra-Water, xsrealism, xsrealism-pbr; jg-rtx and Shaderpack-Vanilla-PT are referenced for technique only because their licences are incompatible). For sharpness, 1× displays render with 1.25× supersampling (up to 2× DPR), the composite applies a light unsharp mask, foliage uses alpha-to-coverage, and texture anisotropy is 16×. For performance, the shadow map is cached and redrawn only on day/night changes, and adaptive resolution is a last-resort notch (two slow windows, never below 85% of the base ratio, 4× MSAA always kept).

Geometry follows the same direction: roofs are no longer flat planes but concave 举折 profiles (six clipped bands per slope) with overhanging tile skirts and dark fascia boards at the eaves, upturned ridge-end horns, and two saddle-gable profiles (curved and stepped, each with a tile coping). Along Nanhou Street shopfronts get timber posts, waist eaves, plank infill, panelled double-leaf doors and ribbed paper lanterns, with a timber belt course and lattice windows on the upper storey; other walls carry panelled doors with stone lintels and thresholds. Courtyards close their front wall with a tiled gatehouse, and foliage adds noise-displaced puffs with alpha-cutout leaf cards plus a ring of blossom cards around the heart tree.

The street itself is inhabited: capsule-figure pedestrians walk Nanhou Street and the side lanes, eight market stalls with striped cloth awnings and baskets of goods line the kerbs, and lacquer shop plaques (匾额) hang above the shop doors. Two red-columned paifang archways with a 南后街 name board mark the north and south mouths of the street. Water and greenery were expanded too: a waterside pavilion on the southern pond is reached by a zigzag stone bridge, the western canal gets stone embankments, lotus pads and reeds plus a stepped stone arch bridge, and the park holds a pavilion with a covered corridor, banyans, bamboo and rockery; courtyards add wells, flower beds and bamboo, and the water and park polygons are kept clear of procedural courtyard lots.

## Heart tree and real photographs

A dedicated model of the heart tree on Nanhou Street: a heart-shaped double-lobed canopy, forked trunk, buttress roots, and aerial roots; click it to fly in for a close-up. Its position is indicative for the street segment.

All 20 locations have real photographs from Wikimedia Commons in their detail panel, click to enlarge; scroll or button zoom (100%–400%), drag when enlarged, reset, and `Esc` or the close button to return. Images ship with the site, and full image proportions are preserved on mobile.

Photographs are licensed CC BY-SA by their respective authors and are not covered by the code's MIT licence. Authors, sources, and licences are in `public/data/photos.json` and [sources.md](sources.md). The published version only resizes and recompresses to JPEG; the place preview is a container crop.

- `src/heart-tree.ts`: heart-tree detail modelling.
- `src/photos.ts`: photo detail and zoomable viewer.
- `public/photos/`: 20 local photographs.

## TopoExport layout comparison

On 2026-09-23, Overture Buildings 2026 was exported and cross-checked against the common coverage: 899 existing footprints matched, 216 new non-overlapping footprints were added, 63 of them inside the core area. The project now holds 1,117 building polygons (901 from OSM + 216 supplementary) while keeping the original 294 courtyard holes.

[View the comparison image](comparison/building-comparison.png) · [Method, scope, and licence](comparison/README.md). The added footprints supplement the map data and have not been verified by field survey.
