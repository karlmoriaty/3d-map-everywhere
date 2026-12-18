//  assets/street/curve-mirror.ts —— カーブミラー（街角の凸面鏡）
//  日本の生活道路の角に必ずある橙色フレームの凸面鏡。細い亜鉛メッキ鋼管 + 円形鏡 + 取付アーム。
//  鏡面は「空が映っている」見え方にするため、Canvas2D でグラデーション（空＋低木の映り込み）を焼く。
//  単位メートル / 原点＝支柱と地面の接触点 / +Y 上 / 正面 +Z（鏡が向く側）
import * as THREE from 'three';
import { grp, mesh, cyl, sph, tor, box, rbox, finish, rand, weather } from '../../core/kit';
import { MAT } from '../../core/materials';
import { PAL } from '../../core/palette';
import { makeCanvas, toTexture, TEX } from '../../core/textures';

export const meta = {
  id: 'curve-mirror',
  real: [0.78, 2.62, 0.42],
  origin: 'ground-center',
};
export const DEFAULT_OPTIONS = { seed: 71, height: 2.62 };

const D2R = Math.PI / 180;

/** 鏡面に映る空＋並木のぼかし（静止テクスチャ・キャッシュ） */
let _mirrorTex = null;
function mirrorTexture() {
  if (_mirrorTex) return _mirrorTex;
  if (typeof document === 'undefined') return null;
  const cv = makeCanvas(160);
  if (!cv) return null;
  const { g, w, h } = cv;
  // 空：淡い青から白へ（凸面鏡に映る春空。中心に青い「瞳」が出来ないよう控えめに）
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#a9c7e0');
  sky.addColorStop(0.5, '#cfdfea');
  sky.addColorStop(0.78, '#edf0ea');
  sky.addColorStop(1, '#e3e6da');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  // 凸面鏡らしい歪み：外側へ向かう同心円のハイライト（弱く・縁寄り）
  const hl = g.createRadialGradient(w * 0.36, h * 0.28, 4, w * 0.5, h * 0.45, w * 0.62);
  hl.addColorStop(0, 'rgba(255,255,255,0.42)');
  hl.addColorStop(0.5, 'rgba(255,255,255,0.06)');
  hl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hl;
  g.fillRect(0, 0, w, h);
  // 下側：街路樹の映り込み（ぼかした緑の塊、最下沿だけ）
  const rnd = rand(20261217);
  for (let i = 0; i < 20; i++) {
    const x = w * (0.08 + rnd() * 0.84);
    const y = h * (0.86 + rnd() * 0.12);
    const r = 9 + rnd() * 15;
    const gr = g.createRadialGradient(x, y, 1, x, y, r);
    gr.addColorStop(0, i % 4 === 0 ? 'rgba(225,185,198,0.34)' : 'rgba(118,148,106,0.30)');
    gr.addColorStop(1, 'rgba(118,148,106,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  // 映り込みの地平（うっすら白い帯）
  g.fillStyle = 'rgba(255,255,255,0.2)';
  g.fillRect(0, h * 0.83, w, h * 0.03);
  _mirrorTex = toTexture(cv, { repeat: 1 });
  return _mirrorTex;
}

export function build(options: any = {}) {
  const seed = options.seed ?? 71;
  const H = options.height ?? 2.62;
  const rnd = rand(seed);
  const g = grp('curve-mirror');

  /* ------------------------------ 素材 ------------------------------ */
  const mGalv = MAT.metalPaint('#9aa3a2', { worn: 0.55, repeat: 2 });
  const mGalvDark = MAT.metalPaint('#7f8886', { worn: 0.7, repeat: 2 });
  const mOrange = MAT.paint('#cf6a28', { steps: 4, spec: 0.2, sheen: 0.03, shadowAmt: 0.86 });
  const mBack = MAT.paint('#c9c6bd', { steps: 4, spec: 0.1, shadowAmt: 0.9 });
  const mConcrete = MAT.concrete({ base: PAL.concreteDark, repeat: 1, cracked: true });
  const mMirror = MAT.paint('#ffffff', {
    map: mirrorTexture(), graphic: true, steps: 5, spec: 0.75, specPower: 120, specCut: 0.08, sheen: 0.16, shadowAmt: 0.92,
  });

  /* ------------------------------ 根元（コンクリート枠） ------------------------------ */
  g.add(mesh(cyl(0.105, 0.13, 0.05, 16), mConcrete, { pos: [0, 0.025, 0], name: 'collar' }));
  g.add(mesh(cyl(0.085, 0.098, 0.03, 16), MAT.concrete({ base: '#bdb6a6', repeat: 1 }), { pos: [0, 0.06, 0] }));
  weather(g, { w: 0.2, h: 0.07, pos: [0.02, 0.035, 0.08], kind: 'dirt', color: '#6b6052', opacity: 0.5, seed: seed + 1, count: 2 });

  /* ------------------------------ 支柱（亜鉛メッキ鋼管） ------------------------------ */
  // 少しテーパー：根元 0.040 → 上 0.032、上端は鏡の少し上で丸キャップ
  const poleH = H - 0.32;
  const pole = mesh(cyl(0.032, 0.041, poleH - 0.08, 14), mGalv, { pos: [0, 0.08 + (poleH - 0.08) / 2, 0], name: 'pole' });
  g.add(pole);
  g.add(mesh(sph(0.036, 12, 8), mGalvDark, { pos: [0, poleH + 0.01, 0], name: 'pole-cap' }));
  // 根本の錆・土汚れ
  weather(g, { w: 0.09, h: 0.16, pos: [0.026, 0.32, 0.02], kind: 'rust', color: PAL.rust, opacity: 0.55, seed: seed + 3, count: 3, spread: 0.02 });
  weather(g, { w: 0.06, h: 0.1, pos: [-0.02, 0.16, 0.03], kind: 'dirt', color: '#5f574a', opacity: 0.4, seed: seed + 4, count: 2 });

  /* ------------------------------ 取付アーム ------------------------------ */
  // 支柱から短い腕を出し、その先に鏡（下向きに少し傾ける）
  const headY = poleH - 0.02;          // 鏡の中心高さ（≈2.28）
  const headZ = 0.16;
  g.add(mesh(cyl(0.02, 0.02, 0.24, 10), mGalvDark, { pos: [0, headY - 0.01, 0.06], rot: [Math.PI / 2, 0, 0], name: 'arm' }));
  g.add(mesh(rbox(0.07, 0.11, 0.04, 0.008, 2), mGalvDark, { pos: [0, headY - 0.01, 0.03], name: 'arm-clamp' }));
  // クランプのボルト
  for (const s of [-1, 1]) g.add(mesh(cyl(0.008, 0.008, 0.05, 6), mGalvDark, { pos: [s * 0.047, headY - 0.01, 0.03], rot: [0, 0, Math.PI / 2] }));

  /* ------------------------------ 鏡体 ------------------------------ */
  const head = grp('mirror-head', { pos: [0, headY, headZ] });
  // 少し下を向く：ローカル X 軸まわりに -8°
  head.rotation.x = 8 * D2R;
  g.add(head);

  const R = 0.33;                       // 鏡の有効半径
  // 外枠（橙色の樹脂製リング）
  head.add(mesh(tor(R + 0.012, 0.026, 12, 28), mOrange, { name: 'frame', pos: [0, 0, 0.012] }));
  // 背面の器（くぼんだ円盤）
  const shell = mesh(cyl(R + 0.01, R - 0.04, 0.075, 28), mBack, { name: 'shell', pos: [0, 0, -0.045], rot: [Math.PI / 2, 0, 0] });
  head.add(shell);
  // 背面の補強リブ（十字）
  head.add(mesh(box(R * 1.9, 0.03, 0.02), mBack, { name: 'rib-h', pos: [0, 0, -0.085] }));
  head.add(mesh(box(0.03, R * 1.9, 0.02), mBack, { name: 'rib-v', pos: [0, 0, -0.085] }));

  // 凸面鏡：球冠（半径 1.05 m の球を切り取ったような緩やかな凸）
  const capR = 1.05;
  const theta = Math.asin(Math.min(0.999, (R - 0.004) / capR));
  const cap = new THREE.SphereGeometry(capR, 30, 10, 0, Math.PI * 2, 0, theta);
  cap.rotateX(Math.PI / 2);             // 極を +Z に向ける
  cap.translate(0, 0, -(capR - 0.052));  // 頂点が z = +0.052 に来るよう奥へ
  head.add(mesh(cap, mMirror, { name: 'mirror-glass', cast: false }));

  // 鏡の縁の内側に細い黒いゴム縁
  head.add(mesh(tor(R - 0.006, 0.008, 8, 28), MAT.paint('#3a3a3d', { steps: 2, spec: 0.1 }), { pos: [0, 0, 0.028] }));

  // 鏡の下に小さな「カーブ注意」プレート（白地に黒字・経年で色褪せ）
  {
    const plate = grp('sub-plate', { pos: [0, -R - 0.16, 0.015] });
    head.add(plate);
    plate.add(mesh(rbox(0.34, 0.13, 0.012, 0.012, 2), MAT.paint('#eceadf', { steps: 3, spec: 0.14 }), { name: 'plate' }));
    const tex = (TEX as any).signboard ? (TEX as any).signboard({ text: 'カーブ注意', bg: '#eceadf', fg: '#2f3a33', size: 150 }) : null;
    if (tex) {
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.1), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
      pm.position.set(0, 0, 0.0072);
      plate.add(pm);
    }
    // 汚れ・色褪せ
    weather(plate, { w: 0.3, h: 0.12, pos: [0.02, 0.01, 0.0068], kind: 'dirt', color: '#7a7466', opacity: 0.32, seed: seed + 9, count: 2 });
  }

  return finish(g, { outline: 'thin' });
}

export default build;
