import { accessSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// 这些地图的 dist/ 由上游仓库直接提供（vite base 已是 './'）。
// 根盘为 FAT32，npm workspaces 无法为新目录建 symlink，因此不走 npm build，
// 只校验既有产物；需要重新构建源码时用 `npm run build:source`。
const dist = join(process.cwd(), 'dist');
try {
  accessSync(join(dist, 'index.html'));
} catch {
  console.error('keep-dist: dist/index.html 不存在，请先运行 npm run build:source');
  process.exit(1);
}
const files = readdirSync(dist, { recursive: true }).length;
console.log(`keep-dist: 复用既有 dist/（${files} 项）`);
