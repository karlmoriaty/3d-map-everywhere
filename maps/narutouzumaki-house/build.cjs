const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const base_path = __dirname;
// 源码已迁移到 .ts（内容仍是可执行 JS，无类型标注），直接拼接后交给浏览器
const source_names = ['core.ts', 'room.ts', 'street.ts', 'machines.ts', 'effects.ts', 'main.ts'];
const app_code = source_names.map((name) => fs.readFileSync(path.join(base_path, name), 'utf8')).join('\n');
new vm.Script(app_code, { filename: 'sandbox-app.js' });
const three_code = fs.readFileSync(path.join(base_path, 'three-r160.min.js'), 'utf8');
const shell = fs.readFileSync(path.join(base_path, 'shell.html'), 'utf8');
const html = shell.replace('/*THREE_LIBRARY*/', () => three_code.replace(/<\/script/gi, '<\\/script')).replace('/*APP_CODE*/', () => app_code);
const output_path = process.argv.includes('--final') ? path.join(base_path, '..', '深夜拉面摊-体素沙盘.html') : path.join(base_path, 'preview.html');
fs.writeFileSync(output_path, html, 'utf8');
console.log(JSON.stringify({ path: output_path, bytes: Buffer.byteLength(html), external_tags: /<(?:script|img|link)[^>]+(?:src|href)=["']https?:/i.test(html) }, null, 4));
