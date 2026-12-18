// 天空与环境的程序化生成器：天气模块只提供「六级色阶 + 太阳参数」，这里负责画出来。
// 背景是一条 8×512 的竖向渐变（贴到 scene.background），环境是同构的 equirect 画布
// 过一遍 PMREM。背景每帧可以重画（8 px 宽，成本可忽略），PMREM 不行，所以按天气缓存。
import * as THREE from 'three';

/* --------------------------------------------------------------------------
 * 淡い積雲のレイヤー（1 枚だけ焼いて毎回貼る）。
 * 以前の背景は 8×512 の縦グラデだけ＝「雲のない空」で、どんなに上映調にしても
 * 空が「壁」に見えていた。雲は静止画でいい（背景はもともとスクリーン空間の
 * グラデーションで、カメラを回しても動かない）ので、キャンバスに 1 度だけ
 * 描いて paintBackdrop が drawImage する。天気切替のトランジション中は
 * 毎フレーム呼ばれるため、描き直さず貼るだけにしてある。
 * ------------------------------------------------------------------------ */
let _cloudLayer = null;
function cloudLayer() {
  if (_cloudLayer) return _cloudLayer;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  let seed = 20261217;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  /* 雲块：画面上半に 6 つ。x/y は 0..1 の画面座標、rx/ry は半径比 */
  const clusters = [
    { x: 0.10, y: 0.19, rx: 0.14, ry: 0.042, n: 11 },
    { x: 0.37, y: 0.11, rx: 0.19, ry: 0.055, n: 15 },
    { x: 0.72, y: 0.22, rx: 0.17, ry: 0.046, n: 13 },
    { x: 0.93, y: 0.09, rx: 0.12, ry: 0.04, n: 9 },
    { x: 0.55, y: 0.31, rx: 0.13, ry: 0.034, n: 8 },
    { x: 0.20, y: 0.36, rx: 0.10, ry: 0.028, n: 7 },
  ];
  for (const cl of clusters) {
    const cx = cl.x * c.width, cy = cl.y * c.height;
    const rx = cl.rx * c.width, ry = cl.ry * c.height;
    // 底の陰（うっすら灰青）：雲に厚みを出す
    for (let i = 0; i < cl.n; i++) {
      const u = (rnd() + rnd()) - 1;            // 三角分布 -1..1
      const px = cx + u * rx * 0.9;
      const py = cy + Math.abs(u) * ry * 0.42 + ry * 0.28;
      const pr = ry * (1.5 + rnd() * 1.2) * (1 - Math.abs(u) * 0.4);
      const gr = g.createRadialGradient(px, py, 1, px, py, pr);
      gr.addColorStop(0, 'rgba(146,162,188,0.11)');
      gr.addColorStop(1, 'rgba(146,162,188,0)');
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(px, py, pr * 1.7, pr * 0.9, 0, 0, Math.PI * 2); g.fill();
    }
    // 雲のパフ（白・柔らか）
    for (let i = 0; i < cl.n; i++) {
      const u = (rnd() + rnd()) - 1;
      const px = cx + u * rx;
      const arch = 1 - u * u;                   // 中央が盛り上がる
      const py = cy - arch * ry * 0.55 + (rnd() - 0.5) * ry * 0.7;
      const pr = ry * (0.85 + rnd() * 1.15) * (0.55 + 0.45 * arch);
      const gr = g.createRadialGradient(px, py - pr * 0.25, pr * 0.05, px, py, pr);
      gr.addColorStop(0, 'rgba(255,253,248,0.34)');
      gr.addColorStop(0.5, 'rgba(253,251,246,0.2)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(px, py, pr * 1.45, pr, 0, 0, Math.PI * 2); g.fill();
    }
  }
  _cloudLayer = c;
  return c;
}

/** 背景用的竖向色阶条。stops 数量固定为 6，天气之间才能逐槽插值。 */
export function makeBackdrop(stops) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  paintBackdrop(t, stops);
  return t;
}

export function paintBackdrop(tex, stops) {
  const c = tex.image;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, c.height);
  stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s.isColor ? '#' + s.getHexString() : s));
  g.fillStyle = gr;
  g.fillRect(0, 0, c.width, c.height);
  // 雲の見え方は空の明るさに従う：晴はっきり、曇は中位、夜は消える
  const cl = cloudLayer();
  if (cl) {
    const top = stops[0];
    const hex = (top && top.isColor ? top.getHexString() : String(top || '')).replace('#', '');
    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const gg = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;
    const lum = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
    const a = Math.max(0, Math.min(1, (lum - 0.22) * 1.35)) * 0.95;
    if (a > 0.03) {
      g.globalAlpha = a;
      g.drawImage(cl, 0, 0, c.width, c.height);
      g.globalAlpha = 1;
    }
  }
  tex.needsUpdate = true;
}

/**
 * equirect 天空 → PMREM 环境贴图。
 * sun 为 null 时不画日轮（阴雨/夜晚），否则按 x/y/r/颜色画一团带光晕的高光。
 * clouds.n>0 时叠几层扁椭圆云，alpha 控制云的不透明度。
 * haze 是地平线那一条暖雾带（原 lighting.js 的天空就有，去掉会让低角度反弹光偏冷）。
 */
export function makeEnvironment(renderer, cache, { stops, sun, clouds, haze }) {
  if (cache.map) return cache.map;
  const w = 512, h = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, h);
  stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s.isColor ? '#' + s.getHexString() : s));
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  if (haze) {
    const hg = g.createLinearGradient(0, h * haze.y0, 0, h * haze.y1);
    hg.addColorStop(0, `rgba(${haze.rgb},0)`);
    hg.addColorStop(0.5, `rgba(${haze.rgb},${haze.alpha})`);
    hg.addColorStop(1, `rgba(${haze.rgb},0)`);
    g.fillStyle = hg;
    g.fillRect(0, 0, w, h);
  }
  if (sun) {
    const sx = w * sun.x, sy = h * sun.y;
    const sg = g.createRadialGradient(sx, sy, sun.core || 2, sx, sy, sun.r);
    sg.addColorStop(0, sun.inner);
    sg.addColorStop(0.25, sun.outer);
    sg.addColorStop(1, 'rgba(255,240,206,0)');
    g.fillStyle = sg;
    g.fillRect(0, 0, w, h);
  }
  if (clouds && clouds.n) {
    for (let i = 0; i < clouds.n; i++) {
      const x = Math.random() * w;
      const y = h * (clouds.band[0] + Math.random() * (clouds.band[1] - clouds.band[0]));
      const rw = 40 + Math.random() * 120, rh = 6 + Math.random() * 16;
      const cg = g.createRadialGradient(x, y, 0, x, y, rw);
      cg.addColorStop(0, `rgba(255,255,255,${clouds.alpha})`);
      cg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = cg;
      g.save();
      g.translate(x, y);
      g.scale(1, rh / rw);
      g.translate(-x, -y);
      g.beginPath();
      g.arc(x, y, rw, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const env = pmrem.fromEquirectangular(tex).texture;
  pmrem.dispose();
  tex.dispose();
  cache.map = env;
  return env;
}
