import { mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// 单文件项目打包：把入口 HTML 复制成 dist/index.html。
// 优先 index.html；没有则用 preview.html（voxel-ramen-stall 的构建产物）。
const candidates = ['index.html', 'preview.html'];
const source = candidates.find((name) => existsSync(join(process.cwd(), name)));
if (!source) {
  console.error('copy-static: 找不到 index.html 或 preview.html');
  process.exit(1);
}
mkdirSync(join(process.cwd(), 'dist'), { recursive: true });
copyFileSync(join(process.cwd(), source), join(process.cwd(), 'dist', 'index.html'));
console.log(`copy-static: ${source} -> dist/index.html`);
