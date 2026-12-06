# Introduction

Ten walkable 3D scenes that run directly in the browser. Click a link and you are inside — no downloads, no installs.

**Live site**: <https://karlmoriaty.github.io/3d-map-everywhere/>
**Source**: <https://github.com/karlmoriaty/3d-map-everywhere>

## What this project is

A static portfolio of 3D scenes. Each map is an independent project with its own build setup; the root build script collects them into a single gallery site. Nine maps use Three.js; one (Neon After Hours) is written from scratch in raw WebGL 2.

## Three hard constraints

1. **Fully static** — no backend, no database. The build output runs on any static host.
2. **Zero external dependencies** — no CDN, no Google Fonts, no online map tiles. The two single-file cathedrals even embed Three.js itself.
3. **Independently deployable** — every map opens on its own and also works as a chapter of the portfolio.

## Where to go next

- [Quick Start](/guide/quick-start) — run it locally
- [Map Guide](/maps/overview) — the ten scenes and what makes each one different
- [Architecture](/technical/architecture) — how the build pipeline works
- [FAQ](/reference/faq) — common questions

::: tip
This documentation site is built with VitePress and deployed as a subpath of the main GitHub Pages site. The Wiki is a separate, more informal knowledge base — both are maintained in English.
:::
