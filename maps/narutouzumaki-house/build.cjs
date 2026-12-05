const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const base_path = __dirname;

// 源码已是带类型标注的 .ts，拼接前必须转译成 JS，否则浏览器无法执行。
// 借用相邻地图（山城重庆）安装的 TypeScript，避免在本目录再装一份。
const ts = require(path.join(base_path, '..', 'myhometown-chongqing', 'node_modules', 'typescript'));

const source_names = ['core.ts', 'room.ts', 'street.ts', 'machines.ts', 'effects.ts', 'main.ts'];
const app_code = source_names
  .map((name) => {
    const src = fs.readFileSync(path.join(base_path, name), 'utf8');
    return ts.transpileModule(src, {
      compilerOptions: { module: ts.ModuleKind.None, target: ts.ScriptTarget.ES2020 },
      fileName: name,
    }).outputText;
  })
  .join('\n');
new vm.Script(app_code, { filename: 'sandbox-app.js' });

const three_code = fs.readFileSync(path.join(base_path, 'three-r160.min.js'), 'utf8');
const shell = fs.readFileSync(path.join(base_path, 'shell.html'), 'utf8');
const html = shell.replace('/*THREE_LIBRARY*/', () => three_code.replace(/<\/script/gi, '<\\/script')).replace('/*APP_CODE*/', () => app_code);
const output_path = process.argv.includes('--final') ? path.join(base_path, '..', '深夜拉面摊-体素沙盘.html') : path.join(base_path, 'preview.html');
fs.writeFileSync(output_path, html, 'utf8');
console.log(JSON.stringify({ path: output_path, bytes: Buffer.byteLength(html), external_tags: /<(?:script|img|link)[^>]+(?:src|href)=["']https?:/i.test(html) }, null, 4));
