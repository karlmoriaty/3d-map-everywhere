# Quick Start

## Run the whole portfolio

Requires Node.js 22.12+.

```bash
npm ci
npm run dev
```

`npm run dev` builds all ten maps and starts a local preview. The address is printed in the terminal.

To build without previewing:

```bash
npm run build
```

The output lands in `dist/`:

```
dist/
├── index.html          gallery home
├── play/<slug>/        each map's build output
└── media/<slug>/       declared cover and scene images
```

## Run one map

Every map is an independent project:

```bash
cd maps/atlantis-resort
npm install
npm run dev
```

Some maps (Cologne Cathedral, Great Miracle, Neon After Hours) are pure single files — double-click `index.html`, no build step needed.

## Run the documentation site locally

```bash
npm run docs:dev
```

The site is served at the path configured by `base` in `docs/.vitepress/config.mjs`, so locally it lives under `/3d-map-everywhere/docs/`.

Build it with:

```bash
npm run docs:build
```

## Add a new map

1. Create a lowercase directory under `maps/` (letters, digits, hyphens only).
2. Add buildable web source and runtime assets.
3. Add `package.json` and `map.json`. See the [map.json Contract](/reference/mapjson).
4. Ensure `npm run build` produces `dist/index.html` with **relative asset paths**.
5. Put cover and scene images in `images/`, using lowercase filenames.
6. Run `npm run build` at the root — the gallery, chapters, and play path are generated automatically.

## Next steps

- [Map Guide](/maps/overview) — explore the ten scenes
- [Controls Reference](/maps/controls) — all map-specific keys
- [Development](/technical/development) — verification tools and cross-platform notes
