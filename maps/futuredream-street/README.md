# 赛博朋克 · Neon After Hours

> Copyright © 2026 karlmoriaty · [GitHub](https://github.com/karlmoriaty) · [Portfolio repository](https://github.com/karlmoriaty/3d-map-everywhere)

A 3D cyberpunk rain-night street mood piece. Raw WebGL 2 draws the neon signs, slanting rain, thin fog, wet asphalt, and glass reflections; the block geometry, textures, and visible glyphs are all generated procedurally inside a single HTML file.

## Running

Double-click `index.html` to open it offline, in any modern browser that supports WebGL 2 with hardware acceleration. No dependencies to install, no server to start, no assets to download.

- Mouse move: slight camera parallax.
- Space / pause button: pause or resume the animation.
- F / fullscreen button: toggle fullscreen.
- H: show or hide the UI.
- Save button: export the current frame as a PNG without UI text or control buttons.

## Implementation and verification

- Raw WebGL 2, single file; no Three.js, CDN, external models, images, fonts, or audio.
- Planar reflections, puddle and rough-wet surface zones, raindrop ripples, the opposite shopfront reflected in glass, distance fog, bloom, and edge smoothing.
- Umbrella-carrying pedestrians, slanted awnings, fire escapes, pipes, shops, vending machines, and distant towers are all generated in code.
- Animation runs at up to 60 fps; pausing and background states stop continuous animation scheduling, the render pixel budget is capped, and a failed allocation retries at a lower resolution.
- Verified in an isolated offline Chrome process across widescreen, high-DPI narrow screens, pause, reduced-motion mode, zoom while paused, and PNG export; no script or WebGL errors, and the standalone page made no external resource requests. Performance on other devices still depends on GPU and browser.

This directory contains only `index.html` and this document; the source HTML is byte-identical to the delivered standalone file. The portfolio's publish script adds a unified source entry, sharing, and visit-statistics layer to the `_site` copy — see [repository maintenance notes](https://github.com/karlmoriaty/3d-map-everywhere).

## Original prompt (Chinese)

```text
做一个三维赛博雨夜街区：霓虹招牌在雨幕里发光，湿滑路面映出斑驳倒影，雨丝斜落、远处雾气弥漫，招牌灯光在水洼与玻璃上流动。画风、街区布局与镜头由你自由决定，唯一重点是把它做成一张赛博雨夜的氛围图，把光影与反射做到耐看。
编写时不可查阅或复用任何本地既有项目、模板、素材、库与文件，须百分百自主实现；交前请自查，确认无报错、能正常运行。
最终只交一个可直接双击打开、无外部依赖的 HTML 文件；若用到 Three.js 等库请内嵌或改用原生 WebGL／Canvas 自实现，几何、材质、贴图、字体、音效均程序化生成或内嵌，禁止外部链接、CDN、网络请求与外部模型、图片、音频。
```

Follow-up request (original):

```text
整体再优化一下
```

## Files

- `index.html`: the complete standalone scene and renderer.
- `README.md`: run instructions, verification boundaries, and the original generation prompt.

Code is under the repository's MIT licence; no external assets are included.
