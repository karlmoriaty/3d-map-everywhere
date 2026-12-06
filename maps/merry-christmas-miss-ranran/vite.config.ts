import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    // Spark packages its WebAssembly decoder with the renderer, and the scene itself is a single
    // entry, so a single chunk is both simplest and correct. Splitting three into its own chunk
    // breaks Rollup's cross-chunk side-effect analysis: it stops seeing this page's reads of
    // `Reflector` instance properties and deletes `this.camera = new PerspectiveCamera()` from the
    // constructor as dead code, leaving `deck.camera` undefined and the whole page failing to boot.
    chunkSizeWarningLimit: 6000,
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
});
