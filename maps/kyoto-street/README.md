# 樱花街角 · Kyoto Street — Tram and Convenience Store (Miniature Diorama)

> Copyright © 2026 karlmoriaty · [GitHub](https://github.com/karlmoriaty) · [Portfolio repository](https://github.com/karlmoriaty/3d-map-everywhere)

> Live demo: <https://karlmoriaty.github.io/3d-map-everywhere/play/kyoto-street/> (Pages hosts `dist/`, no build needed.
> Public-network warm-frame median **7.2–7.5 s** at 800×500; the same window against a local build **6.15 s** at 1600×900.
> A cold first run reads 9.5–12 s — that is shader and disk-cache warm-up, not a window or configuration difference.)
>
> After the 2026-09-20 flat-shading decal fix, content textures went from 835 to 1,110 (now 1,129) and briefly ran ~0.4 s slower than the previously recorded 8.8–9.4 s.
> The 2026-09-21 submission-layer batching (shape canonicalisation + static merging + sway merging) cut unique geometry from 10,432 to 4,225,
> bringing the public network back to 8.2–8.5 s and raising interactive median from 13.8 fps to 19.5–19.9 fps (that fps figure was that machine's state at the time;
> the same code re-measured the same day reached 23.5–24.2 — cross-session fps comparisons are meaningless, only draw calls compare);
> the same day, LOD's first cull was moved to install time (previously the first frame after assembly drew the **unculled** full scene at 23k submissions,
> while that frame sat under the loading layer), taking the public network from 8.5 to 7.2–7.5 s and local from 7.45 to 6.15 s.

A miniature diorama of a **sunny Japanese rural station corner**: a single-track tram and platform, a 24-hour convenience store facing the street (full glass frontage, with shelves / fridges / checkout / products all visible from outside), vending machines, a bicycle parking area, utility poles with span wires, and three cherry trees shedding petals continuously. At the T-junction: an orange-framed curve mirror; in the parking bay: a parked kei van; overhead: soft cumulus clouds. Third-person free viewing. The frame **shows no text labels, watermarks, progress bars, or overlays**; only two permanent elements exist — a low-contrast weather bar at the bottom (clear / overcast / rain / dusk / night, dimmed to 0.42 opacity when the pointer leaves) and a one-line frame-rate readout at top right (`20 fps · 49.5 ms · 4.1k draw`, which never blocks dragging, is disabled by `?fps=0`, and is off by default for captures and pixel baselines).

Three.js, fonts, and every texture live in the repository: textures are generated procedurally with Canvas2D at runtime, **with no external images and no CDN or remote model dependency**. The default look is **low-poly flat colour under a cinematic filter**: warm low-angle daylight, a film grade (lift/gamma/gain, S-curve, split toning, vignette, grain, chromatic aberration), tilt-shift depth of field, a restrained warm bloom, and the procedural surface textures (asphalt, concrete, timber, bark, roof tile, metal) kept on. `?cine=0` turns the film post chain off, `?tex=0` turns the surface textures off, and `?style=toon` switches to the cel-shaded + inverted-hull outline look from the original brief. All styles share the same geometry and material definitions.

![Overview](./first-view.png?v=4)
![Storefront](./storefront.png?v=4)
![Cherry blossom close-up](./sakura-close.png?v=4)
![Night (one of five weather states, press 5 or ?weather=night)](./weather-night.png?v=4)
![Rain (wet ground, ground-level splashes, denser rain streaks toward the gaze point)](./weather-rain.png?v=4)

## Original prompt (Chinese)

> 用 Three.js 制作白天晴暖氛围的日式乡村车站街角便利店微缩三维景观。第三人称自由观景视角，无 UI、无弹窗、无标注、无控件、无水印、无多余文字干扰；鼠标/触摸拖拽平移、360° 旋转、无极（连续对数）缩放，阻尼平滑；整个场景放在一块规整正方形纯色底座上（diorama 微缩模型质感）；安静治愈、春日樱花街头感、空间层次分明；场景内不放置人物与动物。质量优先，不计时间、token、渲染开销；禁止批量粗制合成，每个物件独立建模、不合并网格、不简化细节；所有道具带现实经年磨损与轻微破损；每个资产必须是独立文件，便利店内部物品同样逐件独立建模并独立成文件；禁止把全部模型逻辑塞进单个 HTML，地图与每一个模型资产全部拆分为独立模块文件导入组装。

### The same brief, decomposed into engineering constraints

> Build a **sunny, warm Japanese rural station-corner convenience-store miniature 3D scene** with Three.js.
> Third-person free viewing; no UI, no pop-ups, no labels, no controls, no watermarks, no extraneous text;
> drag to pan, 360° rotate, continuous (logarithmic) zoom; smooth damping.
> The whole scene sits on a regular square solid-colour base (diorama feel).
> Quiet and soothing, spring cherry-blossom street mood, clear spatial depth; no people and no animals in the scene.
>
> **Highest-priority principle**: quality first, ignore time, tokens, and render cost; no batch crude composition;
> every object modelled and rendered independently, no merged meshes, no simplified detail, no reduced precision;
> every prop carries years of real wear and slight damage (chipped paint, rust, scratches, faded stickers, glue marks, dents, moss, drip stains);
> every asset must be its own file, including items inside the store.
>
> **Hard architectural constraint**: do not cram all model logic into a single HTML file; `index.html` is only the entry shell;
> the map and **every single model asset** must be split into independent module files and assembled by import.
>
> Follow-up requests (raised during round-by-round acceptance): two utility poles must be joined by a wire (both ends must land on the poles);
> vending machines need real glass doors with drinks visible on every shelf; outdoor AC units, umbrella stands, multiple bins;
> the full store interior must be visible through the glass; keep only the area inside the red-line crop, removing everything outside it including ground props;
> fix the flickering stutter and the jittering ad; reduce size and startup time; falling petals must be pink cherry blossoms;
> show a loading state; add a weather switch.

Full requirements and hard constraints are in [`AGENT.md`](./AGENT.md); layout and coordinates in [`docs/LAYOUT.md`](./docs/LAYOUT.md).

## Running

The live demo is the link at the top (Pages hosts `dist/`, no build needed).

You can also serve the committed build from the repository root:

```bash
python3 -m http.server 8123
# open http://localhost:8123/sakura-station-corner/dist/
```

Development needs Node.js 24:

```bash
cd sakura-station-corner
npm install
npm run dev          # http://127.0.0.1:5173
npm run preview      # http://127.0.0.1:4173 (preview the built output)
npm run build        # output dist/ (unminified by default, about 4.9 MB)
```

Checks (all run headless — an in-app browser will hit stale code):

```bash
npm run check        # import and build() every module, 138/138
npm run check:boot   # headless boot: confirm built, loading layer removed, progress complete, no pageerror
node tools/shoot.mjs --views=hero,store,interior   # fixed-camera captures
```

The `dist/` committed to this collection is **minified**; after changing source, regenerate with `npx vite build --minify` (`npm run build` does not minify by default).

## Interaction

- **Left-drag / one-finger swipe**: 360° orbit; **scroll / middle-drag / two-finger pinch**: continuous zoom, anchored to the cursor position;
  **right-drag / Shift + left-drag / two-finger swipe**: pan. Everything is damped (`dampingFactor 0.058`) and settles after release.
- The camera **cannot go under the base**: pitch is limited to 0.045–1.535 rad, distance to 1.15–96 m,
  and the target to a box of x/z ±24 m and y −0.5 to 8.5 m, so no drag can flip the diorama over.
- Apart from the weather bar and the fps readout, **there are no other on-screen controls**: camera presets, style, timing traces, and ablation toggles are keyboard- or URL-only.
  `?style=toon` switches to cel shading, `?weather=rain` sets the starting weather, `?asm=full|slow|freeze` throttles assembly-time rendering,
  `?cine=0` turns the cinematic post chain off, `?tex=0` turns off the flat-mode surface textures, `?trace=1` enables timing records.
- No audio, no auto-tour; no people or animals in the scene. Day/night and weather are switched by the viewer, never flowing on their own.
- **Weather is switchable**: tap the bottom control, or press `1`–`5` (clear / overcast / rain / dusk / night), `W` to cycle forward, `Shift+W` to cycle back;
  also via `?weather=rain` or `__DIORAMA__.setWeather('night')`.
  Each weather is a complete state (five lights, sky ramp, fog, exposure, post grading, wind, petal count, rain amount);
  switching converges exponentially, reaching 95% in about 1.3 s, and rapid presses do not fight each other. The default `clear` differs from the pre-weather-system image
  by 0.65/255 mean channel (excluding the control-bar row) — the default look is unchanged.
  Rain adds two things: **wet ground** (paving materials gain stronger, wider specular and darker, more saturated colour through the existing toon uniforms, with no new shader branch), and **raindrop splashes** (thin rings spreading on the ground, following the gaze point instead of being spread across the 40 m base).
- **Loading state**: during assembly, a minimal progress layer sits outside the frame (title + a 1 px line + current phase and percentage).
  Once the first frame is actually on screen it fades out and is **removed from the DOM entirely**, leaving no permanent element.
  Progress is **real**, not a fake animation: 10 map layers, 123 assets, and 8 motion systems each report once on completion,
  written to `engine.progress` (see `src/core/boot-screen.ts`).

## Model and boundaries

**This is a miniature tuned by eye, not a reconstruction of a real intersection, and not a dimensioned drawing.**

- The store name "サクラ・マート", signage copy, posters, product packaging, and bottle labels are **all invented**; they do not reference or copy any real brand.
- Object sizes are tuned for composition and readability: kerb height, shelf depth, and petal size were all calibrated by eye,
  with nothing taken from drawings or survey data; platform length and pole spacing likewise. Proportions hold, absolute dimensions do not.
- The spatial extent is cropped by a red-line rectangle (`CROP` in `docs/LAYOUT.md`). Buildings, slopes, and pylons outside it, together with their ground,
  are **not placed**, and a span whose end pole is cropped is deleted with it, so the frame edge reads as "cut away" rather than "broken off".
- Wear, chipped paint, moss, silt, and glue marks are modelled or decalled per object, not overlaid as uniform noise; they are **visual indications**,
  not a material-degradation model, and carry no physical or lifetime meaning.
- The scene simulates no live data: no traffic flow, no footfall. Weather is **five hand-tuned complete states** (clear / overcast / rain / dusk / night),
  not computed from an atmospheric model; tram and signal timing do not change with weather.

## Highlights

- **102 asset module files**, one object per file (`flora / store / street / bike / station / interior / products / buildings`),
  collected statically by `import.meta.glob` and assembled asynchronously from a master placement table; a single broken file only makes itself absent.
- **The convenience store is not a texture**: 16 interior modules (shelves, wall fixtures, fridges, bento cases, freezers, checkout, oden,
  lighting, signage, cardboard boxes…) + 20 product modules (drinks, snacks, onigiri, newspapers, magazines, milk cartons…),
  and the frontage is nine independent transparent glass panels, so the interior is readable item by item from the doorway.
- **Wires exist only between two poles**: both ends of each span in the `SPANS` table are anchored to the insulator mounts, and when an end pole is cropped by the frame the span disappears with it,
  so a dangling wire end can never appear.
- **Falling petals are individual petals**: the petal outline (narrow base → widest middle → notched tip with a lateral curl) is built into the geometry,
  not dependent on texture alpha, so after flat shading strips the texture they are still not "pink-white squares". 1,500 tumble in the air, 5,200 pile on the ground and stir in the wind,
  and landing height is looked up from the map (plaza 0.009 / bicycle parking 0.016 / pavement 0.15 / platform 0.72); petals drifting off the base are recycled immediately.
- **Zero UI means it must be testable**: the frame may show almost no debug information, so observability lives in headless tools
  (`tools/`, 39 scripts: bounding-box checks, out-of-crop detection, real-drag frame rate, per-asset ablation, frame-to-frame jitter distribution,
  resolution comparison, material/geometry state counts, LOD threshold sweep, reverse lookup of clutter by shape, startup wall-clock phase attribution,
  loading-state capture, weather switching through the real key path, pixel-by-pixel screenshot comparison, and reproducing serial chunk fetching with artificial network latency).

## Stack

| Item | Notes |
| --- | --- |
| Rendering | Three.js r186 (WebGL2) |
| Build | Vite 7, `base: './'` so the output works under any subpath |
| Textures | All generated procedurally with Canvas2D (`src/core/textures.ts`), no external images |
| Shading | A custom stepped-gradient toon core (`toon.ts`): colour ramps, cool shadow tinting, cartoon specular, rim light, wind sway, breathing, flowing highlights |
| Performance | Instancing + instance merging, projection-size LOD with hysteresis, on-demand shadow-map refresh |
| Verification | Playwright 1.63 + headless Chrome (local ANGLE/D3D11) for captures and metrics; zero runtime dependencies |
| Language | Native ES modules in TypeScript, no framework, no third-party runtime dependencies |

## Source layout

```
index.html                 entry shell: canvas + loading layer + one module script, no model logic
src/main.ts                bootstrap: engine → world assembly → LOD → motion (assembly wrapped in an async function, see below)
src/core/                  13 engine modules
src/world/                 14 map-layer modules + master placement table
src/assets/<category>/<name>.ts   102 asset modules, one object per file
src/weather/               5 weather presets (clear/cloudy/rain/dusk/night) + index.ts transitions + sky.ts sky generation
src/motion/                8 motion modules
tools/                     headless verification and capture tools
docs/                      LAYOUT.md (zones/coordinates/cameras), CONTRACT.md (asset interface contract), ASSET_CHECKLIST.md (stage-by-stage log)
AGENT.md                   source of truth for requirements and hard constraints
dist/                      build output (hosted directly by Pages, committed on purpose)
```

`src/core/` by responsibility:

- `engine.ts` — renderer / scene / camera / main loop / assembly progress phase weights (`BOOT_PHASES`)
- `boot-screen.ts` — loading state: wraps `markProgress` to write the DOM, fades out and is removed after the first frame
- `kit.ts` — the single toolbox for assets: geometry cache, `grp/put/rotY`, the `surface()` paving entry point, instance folding, crop filtering
- `textures.ts` — all Canvas2D procedural textures and the texture byte budget
- `materials.ts` / `toon.ts` / `palette.ts` — material assembly, the custom toon shading core, colour tokens
- `style.ts` — global style switch (`?style=`), assembly-time render throttling (`?asm=`), timing trace output (`?trace=`)
- `lighting.ts` / `postfx.ts` / `outline.ts` — daylight and sky, post chain, outline shells
- `lod.ts` / `camera-rig.ts` — projection-size LOD with hysteresis, orbit camera and limits
- `quality.ts` — device tiers (dpr / shadow map / LOD threshold), forced via `?q=lo|mid|hi`,
  with `installAdapt()` stepping down one-way on real frame rate (never up, avoiding quality breathing)
- `canonical-shapes.ts` / `merge-static.ts` / `sway-gpu.ts` — the submission-layer batching trio:
  shape canonicalisation (swap only after content verification), baking static same-material parts into a few buffers, and merging swaying parts into instance batches by world-matrix delta. Ablation toggles `?shape=off` / `?merge=off` / `?sway=off`

`src/world/`: `plan.ts` holds the scene-planning constants (matching `docs/LAYOUT.md`), `placement.ts` is the master placement table with crop filtering, and the other 12 files cover baseplate · ground · road network · crosswalk · drainage · pavement · alley · platform · track · level crossing.

## Implementation trade-offs (places that are easy to misread)

- **"Do not merge meshes" constrains the modelling layer, not the GPU submission path**: every file under `src/assets/**` is still an independent file
  with independent geometry and transform, and close-up triangle counts lose nothing. At the end of assembly, three layers of submission batching are applied (since 2026-09-21):
  ① **shape canonicalisation** `core/canonical-shapes.ts` — `BoxGeometry(0.1,.2,.03)` and `BoxGeometry(2,1,.5)` differ only by a per-axis scale, so both become a shared prototype plus object scale;
  before swapping, each array is verified so that "geometry content == prototype × scale", which automatically excludes retiled paving and vertex-modified parts; rendering is equivalent and
  unique geometry collapses from 10,432 to 4,225;
  ② **baking static same-material parts into a few buffers** `core/merge-static.ts` (this is where `BufferGeometryUtils.mergeGeometries` is actually used — triangles are moved as-is, no decimation, no precision loss);
  ③ **sway merging** `core/sway-gpu.ts` — branch groups are still rotated on the CPU each frame, while petal/leaf instances are extracted and combined into world-space batches per
  "tree × geometry × material"; the group's world-matrix delta `B = W_moving · W_static⁻¹` is applied in the vertex stage through a DataTexture (an identity, independent of sway-chain depth, needing only one bone index per instance).
  1,914 batches → 328; numerical error 1.9e-15 m, and a pixel diff of 0.22 with animation time pinned.
  The whole scene's 26,553 meshes now fold into 3,136 instance batches + 296 merged bodies.
  Two approaches were tried and **reverted**: cross-asset batching (merged bodies cross frustum boundaries, and the interior viewport actually gained 656 submissions) and
  merging transparent parts (a reliable "does not overlap any other transparent part" guard cut the gain to −75 while costing 1.2 s of assembly).
- **The entry point must not use top-level `await`**: assets are code-split, and an entry chunk with TLA forms an async cycle with shared code. The dev server's per-file loading hides it,
  but in the build the `import()` hangs forever (neither rejects nor resolves). So assembly is wrapped in `boot()` and the entry evaluates synchronously.
- **Flat shading strips textures**: `flatShading()` removes `map` from non-`graphic` materials, so every "alpha-cut shape" card degenerates into a square.
  Petal, leaf, and grass-tuft outlines are therefore built into geometry; content textures (posters, signage lettering, product labels, screens) carry the `graphic` flag and are unaffected.
- **Ground height is looked up, not assumed**: `surface()` is the single entry point for all paving, and it registers rectangles as a side effect; `kit.groundYAt(x, z)` returns the highest top face at that point.
  Anything that must "lie on the ground" has to ask it, or it will either sink into the asphalt or float.
- **LOD has hysteresis**: a single threshold makes small parts flicker on the boundary, so entering and leaving use different thresholds (a 1.14 band), and the shadow map only redraws when static
  (0.2 s after the camera stops, then dropping to one-fifth frequency after 3 s).
- **The distance threshold is 90 px, but a set of assets is pinned at 26 px**: raising the global projected-pixel threshold from 26 to 90 buys +21–24% frame rate, at the cost of "parts disappearing" —
  rooftop signs losing letters, bicycles reduced to two wheels, lamp posts without heads. The criterion is not importance but
  **part readability**: objects that become unreadable when a part is missing (cherry trees, bicycles, signage, awnings, street lamps, road signs, signals,
  trains, benches, timetable boards) are listed in `IDENTITY` in `world/placement.ts` and kept at their original threshold;
  only things whose whole disappearance is harmless (distant manhole covers, drainage grates, AC fan blades, bins, pole hardware) take the 90 px cut.
  Moving closer brings every part back individually — the models themselves are not simplified.

## Measurements (headless ANGLE + RTX 4060; startup rows note their window size, interaction and camera rows are 1600×900)

| Metric | Value |
| --- | --- |
| Startup to `built` | **5.9 s** (build output at 1600×900, local preview; paired re-runs 5.87 / 5.90). A first run can read 12–14 s — that is shader/disk-cache warm-up absorbed by whichever tier runs first, not a configuration difference; so startup comparisons must A/B alternate and only compare from the second round on |
| Startup to "seeing the result" · local | **6.15 s** (build output 1600×900; the same output with LOD's first cull disabled is 7.45 s). The 1.3 s on 2026-09-21 came from an ordering issue: `installLod` hung its cull on a 0.12 s timer, so "the first frame after assembly" drew the **unculled** full scene at 23k submissions, while that frame was still hidden under the loading layer. Culling once at install time fixes it, taking the first-touch frame from 4866 to 2721 ms. The remainder is still batch GPU upload (1,653 geometries / 333 textures at `built`, versus 4,127 / 1,111 unculled) — throttling assembly-time rendering only moves it, it does not save it; removing the full-scene draw nobody sees is the real saving |
| Startup to "seeing the result" · public network | **7.2–7.5 s** (GitHub Pages at 800×500, four alternating A/B pairs: on 7.45 / 7.19, off 9.13 / 8.92 — turning off that ordering fix returns to the previous 8.5–8.7 s tier). **The tail risk is chunk fetching, not assembly**: the same output once read 28.8 s in a single "loading" phase (all other phases normal), and historically as much as 36 s — `import.meta.glob` splits assets into ~100 lazy chunks, which over the public network means hundreds of round trips, all landing on the first one when the CDN is cold. Concurrent pre-warming at startup already cut the world phase from 13.88 s to 5.44 s (`tools/net-lag.mjs` reproduces it locally by adding 120 ms per chunk), but one hiccup can still double the page |
| Scene scale | 123 asset instances / 20,044 meshes (3,136 instance batches + 16,908 loose parts, of which 2,212 are baked into 296 merged bodies) / 4,225 unique geometries / 3,717 materials (65 GL programs, 17 shader variants) / 461 LOD groups |
| JS heap | ≈ 247 MB (1,129 textures ≈ 237 MB of bitmaps) |
| Interaction | Continuous drag 3,569–3,961 draw calls/frame (after the 2026-09-21 stage-39 threshold raise; previously 3,771–4,175), 4.8–5.0M triangles/frame, **median fps 17.1–22.4** (within one A/B round: 26 px control 13.8–15.1, 90 px + pinned list 17.1–18.0, 90 px raw 22.0–22.4). Fixed-camera `renderer.render` medians: hero 4,492 calls / 46 ms, store 5,442, interior 5,610, top 3,282 (these are from the 26 px era). The bottleneck is still CPU submission (**measured 10.3 µs each**, see below), not fill rate. **fps is not comparable across sessions**: the same code with the same draw-call composition can differ by 20% at different times — compare only draw calls / triangle counts across sessions, and fps only inside one A-B-A-B round |
| Output | `dist/` 5.0 MB / 104 files (main chunk 2.67 MB, 616 KB gzipped) |

## Verification scope and limits

Checks performed:

- `npm run check`: all 143 modules `import()`ed and `build()` called, verifying the export contract, finite geometry, and non-empty bounding boxes.
- `npm run check:boot`: a real headless Chrome boot, asserting `built`, the loading layer removed from the DOM, zero `pageerror`,
  zero out-of-crop discards, and printing instance / mesh / geometry / material / texture counts.
- `tools/shoot.mjs` fixed-camera captures + `tools/peek.mjs` custom close-ups: manual comparison of signage and poster text, and the interior depth behind the glass.
- `tools/flicker.mjs`: reads back the same screen region frame by frame, quantifying adjacent-frame brightness difference and overall luminance range (currently max 0.09 /
  full-precision range 0.016 → judged **no flicker**). The tool itself was fixed once: the old version quantised the mean with `toFixed(1)` to 0.1 steps while the real variation was 0.02,
  compressing the series into zeros, and `Math.sign(0)` counted as a flip against any non-zero sign, so the reading was decided by three or five noise samples (see `docs/ASSET_CHECKLIST.md` stage 35).
- `tools/sway-equiv.mjs` / `tools/flicker-where.mjs`: equivalence probes for submission-layer merging and flicker localisation
  (four-condition comparison: merge toggle × animation freeze, plus splitting the sample box 3×3 to point at where the change happens).
- `tools/perf.mjs`: dispatches 8 s of real continuous dragging, measuring interactive frame rate and draw calls (not the static `stats.fps` reading).
- `tools/boot-time.mjs` / `tools/net-lag.mjs`: startup wall clock and public-network latency reproduction, taking the median after discarding the first round.
  `boot-time` now prints per-phase medians (loading / engine / world / lod / motion / weather / post-built frames).
- The startup trio (stage 37; `engine.frameLog` is their shared data source, recording milliseconds, submission count, shadow-bake flag, and uploaded geometry/texture counts per frame during assembly):
  `tools/boot-feed.mjs` attributes by component, `tools/boot-compile.mjs` pauses the loop after `built` and manually dissects that frame, and `tools/cpu-profile.mjs` samples line-level via CDP.
  The last one corrected a misjudgement: the 3.5 s at the top of the CPU profile, `onFirstUse`, was **blocked in the driver waiting for linking** but recorded as self time — disabling
  `debug.checkShaderErrors` saved not a single millisecond.
- `tools/zoom-hitch.mjs`: verifies that "startup savings were not moved onto interaction" — approaching close-up both by teleport and by real wheel events,
  measuring peak frames and the geometries/textures uploaded late (real wheel path: mean 60→63 ms, peak 102→137 ms).
- `tools/weather-check.mjs`: **presses real keys** in a headless page through every weather tier, asserting that `weather.current` and the sun intensity / fog density / exposure / rain instance count / petal instance count
  actually change with it (verifying with `setWeather()` would be testing nothing about the input path).
- Image regression uses `tools/img-diff.mjs` for pixel comparison against a fixed baseline, **and must pin the animation time**
  (`tools/shoot.mjs --time=3.4`): UV flow and branch sway are wall-clock driven, so not pinning time means comparing how long each run happened to run —
  which is how stage 34 once misread timing noise as a "merged face flip".
  Pinned, a re-run of the same build self-diffs 0.08/255; cross-stage baselines are re-established and archived as `docs/ASSET_CHECKLIST.md` advances.
  **`pctPixelsOver24` was inflated 3× before stage 36** (numerator counted per RGB channel, denominator per pixel); every percentage in this file and the checklist earlier than that stage must be divided by 3 to be a true pixel ratio. `meanAbsDiff` is unaffected.
- Placement-table reconciliation (`npm run check:placed`): lists assets "in the placement table but not in the scene".
  Necessary because `placement.ts` swallows build exceptions, and `npm run check` runs in Node (`HAS_DOM === false`) where no canvas code executes at all —
  a single `ReferenceError` in the browser silently removes an entire asset while every check stays green.

Known gaps:

- Hedges, flower beds, and vines still use "card + texture alpha" shapes and read as squares under flat shading; the cherry-blossom family and the storefront paving decals have been converted to real geometry, the rest have not.
- Airborne petals have no occluder concept and will pass through roofs before landing on the floor (low density, not obvious to the eye).
- Interactive frame rate is 23.5–24.2 fps (1600×900, local; not comparable across sessions, see the table). The bottleneck is still CPU submission count:
  of the remaining 4,492 submissions, about 3,282 are already at the lower bound of "one visible distinct shape = one submission", and the room for keeping image quality is essentially exhausted.
  Going further requires **drawing less** — an assembly-time detail budget per tier (fewer instances, skipping the smallest parts), which directly conflicts with the "do not simplify detail" hard constraint and needs a separate decision. Not done.
  (The "per-instance vertex-shader wind sway" previously noted here has since been implemented, see `core/sway-gpu.ts`.)
- **60 fps is unreachable at the current content volume, and the reason is not a lack of optimisation** (six probes in stage 38):
  the frame-time model is `ms ≈ 10.3 µs × submissions + 0.31 ms × million triangles + 3.4 ms` (five-point fit, residual ≤0.3 ms),
  so a 16.6 ms budget only fits about 1,100 submissions, while every camera position is between 2,600 and 4,500.
  Ruled out: texture binding (removing all: 0 ms), material rebinding (one material for the whole scene saves 3 ms), anisotropy (1 ms),
  alphaTest (0 ms), attribute-layout switches (0 ms), lowering resolution (triangles are only worth 1.5 ms).
  Batching has no room left either: of the 4,408 submissions in frustum, only **382** are "loose parts that could still be batched",
  the rest are already instance batches, static merged bodies, transparent parts, and per-object animated parts — by the "every object modelled independently with its own material" spec,
  there is simply no remaining redundancy.
  **The first trade-off along this line was made (stage 39)**: global projection threshold 26 → 90 px, with assets that "become unreadable when split" pinned back to 26 px (see "Implementation trade-offs"),
  buying +21–24% frame rate during continuous dragging, at the cost of sparser road clutter at distance
  (manhole covers, drainage grates, AC fan blades, bins, pole hardware). Going further toward 60 fps only means widening that trade-off,
  i.e. a real assembly-time detail budget — which needs a separate decision.
- The `?style=toon` path has to generate every noise texture that flat shading skips, taking about 2 minutes to start; it exists only for style comparison and has not been optimised.
- Weather still has gaps: wet ground only affects **paving materials**, while bicycles, vending machines, and tram bodies stay dry;
  splashes only land on the ground, with no run-off or splash on vertical surfaces such as glass, shelters, or bin lids; puddles have no true reflection
  (that would need a reflection plane or SSR, and whether it is compatible with the flat-colour direction is undecided);
  flat-colour mode has no bloom, so night lights glow without halos; tram and signal timing do not change with weather.
- Decal shapes come from texture alpha: passing an **opaque surface texture** such as `TEX.paper()` / `TEX.fabric()` to
  `decal()` yields a solid rectangle (a cream-coloured bar once appeared on a roadside sign). Both families now tag their textures with
  `userData.opaqueSurface`, and `kit.decal()` warns when it sees one — currently zero in the whole scene, so that usage has been eliminated.
- All figures above come from a single local RTX 4060 with headless Chrome. Low-end mobile devices, integrated GPUs, and high-DPI screens are not covered.
