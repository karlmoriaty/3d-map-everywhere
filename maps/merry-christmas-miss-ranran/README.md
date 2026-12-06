# 圣诞快乐 · Merry Christmas

A **real-time, interactive 3D Christmas room** built with **Three.js + SparkJS (3D Gaussian splatting) + Web Audio API**. It renders at 60 FPS in the browser and supports 360° first-person roaming, click-to-open gift boxes with Gaussian particle bursts, and more.

---

## Interaction highlights

- **A 360° warm-amber, cinematic living cabin**: a glowing Earth through the forward porthole, and inside — a warm bunk, ivy, Christmas stockings, a star-topped tree, a desk with three damped drawers, an aft airlock door, a vinyl record player, and string lights.
- **Six clickable gift boxes (real Gaussian splats + 3D designer toys)**:
  - Box 1 contains a real 3D Gaussian Splatting model (`woobles.spz`); the other five contain optimised 3D designer-toy models (`.glb`);
  - Clicking a box triggers a **SparkJS Gaussian particle burst + blooming 3D hearts + candy beads bouncing across the floor**. Clicking any candy bead bursts out a floating heart.
- **Physics and detail easter eggs**:
  - Click the tree to shake down brass bells;
  - Click the bunk for a local soft dent or to lift the corner of the blanket, revealing a handwritten Christmas postcard;
  - Click the three desk drawers to pull them out one by one (a Polaroid, a candy cane, and a mini gift box are hidden inside);
  - The aft record player and the airlock wheel each have their own interaction feedback.
- **One-key flight through the window and engineering mode**:
  - Press `V` to glide through the porthole glass to the ship exterior and orbit the giant Christmas ship and the Moon in 360°;
  - Press `G` (or click the star atop the tree) for whole-cabin **zero-gravity float**;
  - Press `E` for the high-contrast warm-gold **engineering wireframe + point-cloud x-ray mode**.

---

## Controls

| Key / action | Function |
| :--- | :--- |
| `W / A / S / D` | First-person cabin roaming / deep-space exterior flight (hold `Shift` to accelerate) |
| `C` | Crouch / stand camera height |
| **Right-mouse drag** | Damped, smooth look-around |
| **Left-mouse click** | Interact with gift boxes, candy beads, the tree, the bunk, drawers, the record player, and the airlock door |
| `F` | Lock the crosshair and enter FPS free-roam (press `Esc` to exit) |
| `V` | Cabin ⇄ fly through the window to the deep-space ship exterior |
| `G` | Toggle whole-cabin zero-gravity float |
| `E` | Toggle engineering wireframe and point-cloud mode |
| `H` | Hide / show all HUD elements (recording mode) |

---

## Running locally

You need [Node.js](https://nodejs.org/) installed (18+ recommended).

After starting, open `http://127.0.0.1:5173` as the terminal prompts (Chrome or Edge with hardware acceleration is recommended).

To build a static production bundle:

```bash
npm run build
```

---

## Stack

- **3D engine**: `three@0.180.0` (WebGL2 + UnrealBloomPass post-processing)
- **3D Gaussian splatting**: `@sparkjsdev/spark`
- **3D toy assets**: generated with GPT-image, mesh-simplified and WebP-compressed with `@gltf-transform`
- **Interaction audio**: procedural synthesis in real time with the native Web Audio API (zero external audio dependencies)
- **Build tool**: `Vite 7`

---

Copyright © 2026 karlmoriaty · [GitHub](https://github.com/karlmoriaty) · [Portfolio repository](https://github.com/karlmoriaty/3d-map-everywhere) · [Portfolio README](../../README.md) · [Asset notes](../../ASSETS.md)
