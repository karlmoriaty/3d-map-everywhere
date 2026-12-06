import { defineConfig } from 'vite';

// 依赖可能被 npm 提升到顶层，也可能嵌套在 @sparkjsdev/spark 之下
// （CI 上出现过 `node_modules/@sparkjsdev/spark/node_modules/three`）。
// 因此这里先把路径规范成正斜杠，再按「谁的目录更深」判断：
// 只要路径里出现 three 的包目录，就归 three，避免被 spark 的分支先截走。
function packageDir(id) {
  const p = id.replace(/\\/g, '/');
  const three = p.lastIndexOf('/node_modules/three/');
  const spark = p.lastIndexOf('/node_modules/@sparkjsdev/spark/');
  if (three > -1 && three > spark) return 'three';
  if (spark > -1) return 'spark';
  return undefined;
}

export default defineConfig({
  base: './',
  build: {
    // Spark packages its WebAssembly decoder with the renderer. Keep that payload cacheable.
    chunkSizeWarningLimit: 3000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          return packageDir(id);
        },
      },
    },
  },
});
