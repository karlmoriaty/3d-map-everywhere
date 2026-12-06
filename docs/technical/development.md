# Development

## Requirements

- Node.js 22.12+
- npm (bundled with Node)
- No Rust, no global build tools

## Commands

From the repository root:

```bash
npm ci
npm run dev          # build + preview
npm run build        # full build to dist/
npm run preview      # preview only
npm run docs:dev     # documentation site dev server
npm run docs:build   # documentation site build
```

Develop a single map:

```bash
cd maps/atlantis-resort
npm install
npm run dev
```

::: warning
Naruto Uzumaki House's `preview.html` is a **build artifact** generated from `shell.html`. Edit the template, not the output.
:::

## Verification tools

**Naruto collision audit**

```bash
cd maps/narutouzumaki-house
node audit-ramen.cjs
```

OBB + SAT over 1,921 sample points across 480.3 seconds, checking 240 moving meshes against 433 static obstacles. Results land in `collision-report.json`.

**Kyoto Street headless scripts** (`tools/`, 39 scripts)

```bash
npm run check            # import + build every asset module
npm run check:boot       # headless boot check
node tools/shoot.mjs --views=hero,store,interior
node tools/perf.mjs      # 8 s of real dragging
node tools/flicker.mjs   # frame-to-frame luminance
node tools/weather-check.mjs
node tools/img-diff.mjs  # pixel baseline comparison
```

`npm run check` runs in Node without DOM, so browser-only `ReferenceError`s can silently remove an asset while checks stay green. `check:placed` reconciles the placement table against actual scene assets.

## Cross-platform notes

**Windows safe-delete**: `npm run build` may fail during cleanup with a `node-safe-delete-shim` error, leaving stale `dist`. Fix by stopping any preview on port 4173, moving `maps/*/dist` and `.portfolio-build-*` into a temp folder, then rebuilding.

**FAT32**: no `npm --workspace`; the build script runs each map's `npm run build` directly.

**Case-insensitive filesystems**: renaming directory case on Windows needs two steps (via a temporary name).

## Debugging

- To verify "zero external dependencies", use headless browsers with `--disable-extensions`; otherwise extension traffic is mistaken for page traffic. Also inspect `importmap`, `@import`, and `new URL()`.
- When something works locally but breaks online, compare chunk layouts. Different chunk layouts mean different bundler behaviour.
- GitHub Pages sends `Cache-Control: max-age=600`. Bust stale content with a query string before suspecting the code.
