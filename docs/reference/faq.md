# FAQ

## What browser do I need?

Any modern browser with **WebGL 2** (Chrome or Edge recommended, hardware acceleration on).

::: warning
"Christmas cabin failed to start" is a catch-all message, not necessarily a browser problem. Any exception inside `run()` produces it. It once occurred because a bundler removed `Reflector`'s camera property as dead code — not because of browser support. Fixed.
:::

## Can I open them offline?

- **Single-file maps**: Cologne Cathedral, Great Miracle, Neon After Hours, Naruto Uzumaki House — double-click the HTML, fully offline.
- **Multi-file maps**: the remaining six — need an HTTP server, but all resources are local and no internet connection is needed.

## Why is the main site slow in mainland China?

GitHub Pages can be intermittent there. Merry Christmas has a [Tencent Cloud mirror](https://merry-christmas-godfather-d5gue4af7d05465c7.webapps.tcloudbase.com/). Every map can also be built locally and self-hosted.

## Why does one map take several seconds to load?

Kyoto Street's measured figures: about 7.2–7.5 s over the public network, 6.15 s locally. Causes: roughly 100 lazy chunks over the network, plus first-load shader and disk cache warming. Mitigations include concurrent chunk pre-warming and submission-layer batching.

## Do they work on mobile?

Most support one-finger rotate and two-finger zoom. Kyoto Street, Great Miracle, Chongqing My Hometown, and Ordinary Alley explicitly support touch. Merry Christmas and Neon After Hours are desktop-oriented.

## Why does one map use different fonts?

To eliminate Google Fonts, Great Miracle uses a system font stack (Songti / PingFang on macOS, SimSun / Microsoft YaHei on Windows). Visually close, not identical.

## Can cross-chunk tree-shaking destroy library code?

Yes — it happened on 2026-12-06. When Three.js moved into its own chunk, Rollup deleted `this.camera = new PerspectiveCamera()` from `Reflector`'s constructor. The fix was to disable `manualChunks` and ship one 3.5 MB chunk. A code fallback was added too, though it cannot fix a closure captured at construction time.

## How do I verify zero external dependencies?

1. Grep source for `importmap`, `@import`, `new URL()`, `https://`.
2. Inspect built HTML/CSS for external URLs.
3. Capture runtime requests in a headless browser with `--disable-extensions` — otherwise extension traffic is misattributed.

## I changed something but the page didn't change

1. Did the artifact hash change? If not, the build did not pick up new code.
2. Did CI succeed?
3. GitHub Pages caches for 600 seconds — bust with `?cb=<timestamp>`.
4. Try a hard refresh (`Ctrl + Shift + R`).
