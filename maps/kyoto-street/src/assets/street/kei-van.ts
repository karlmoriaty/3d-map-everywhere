//  assets/street/kei-van.ts —— 軽バン（街角の駐車枠に停まったままの軽自動車）
//  日本中どこにでもいる箱型の軽バン。角張った車体＋窓帯（ウィンドウバンド）＋ピラーで構成。
//  タイヤは実寸の回転体、ライト・ナンバープレート・ミラー・泥よけ・汚れ付き。
//  単位メートル / 原点＝車体中心の真下（地面接触） / +Y 上 / 車頭 +Z
import * as THREE from 'three';
import { grp, mesh, box, rbox, cyl, sph, tor, finish, rand, weather, decal } from '../../core/kit';
import { MAT } from '../../core/materials';
import { PAL } from '../../core/palette';
import { TEX } from '../../core/textures';

export const meta = {
  id: 'kei-van',
  real: [1.48, 1.84, 3.4],
  origin: 'ground-center',
};
export const DEFAULT_OPTIONS = { seed: 89, color: '#e7e4d8' };

const D2R = Math.PI / 180;

export function build(options: any = {}) {
  const seed = options.seed ?? 89;
  const bodyColor = options.color ?? '#e7e4d8';
  const rnd = rand(seed);
  const g = grp('kei-van');

  /* ------------------------------ 素材 ------------------------------ */
  const mBody = MAT.paint(bodyColor, { steps: 5, spec: 0.28, specPower: 50, sheen: 0.06, shadowAmt: 0.84 });
  const mBodyLow = MAT.paint('#d8d4c6', { steps: 4, spec: 0.2, shadowAmt: 0.88 });   // 下回り（樹脂バンパー）
  const mGlass = MAT.paint('#33424c', { steps: 4, spec: 0.55, specPower: 110, specCut: 0.16, sheen: 0.2, shadowAmt: 0.92 });
  const mTire = MAT.rubber('#24262a');
  const mHub = MAT.metalPaint('#b9bdc0', { worn: 0.45, repeat: 2 });
  const mDark = MAT.paint('#2c2f33', { steps: 3, spec: 0.14, shadowAmt: 0.92 });
  const mChrome = MAT.metal('#cfd4d8', { worn: 0.3 });
  const mHead = MAT.paint('#fff3d2', { steps: 4, spec: 0.5, specPower: 90, sheen: 0.2, emissive: '#ffe9b8', emissiveIntensity: 0.15 });
  const mTail = MAT.paint('#c8452f', { steps: 3, spec: 0.3, shadowAmt: 0.8 });
  const mPlate = MAT.paint('#eceadf', { steps: 3, spec: 0.12 });

  /* ------------------------------ 车体（二段の箱） ------------------------------ */
  // 下段：バンパー回りまで含む腰下。上段：窓帯を含むキャビン。
  const lowY0 = 0.30, lowH = 0.52;
  g.add(mesh(rbox(1.46, lowH, 3.28, 0.1, 3), mBodyLow, { pos: [0, lowY0 + lowH / 2, 0], name: 'lower-body' }));
  const cabY0 = 0.80, cabH = 1.00;
  g.add(mesh(rbox(1.44, cabH, 3.10, 0.13, 3), mBody, { pos: [0, cabY0 + cabH / 2, 0], name: 'cabin' }));
  // 屋根の縁（わずかに盛り上がるルーフパネル）
  g.add(mesh(rbox(1.28, 0.025, 2.82, 0.012, 2), mBody, { pos: [0, cabY0 + cabH + 0.008, -0.02], name: 'roof-cap' }));

  /* ------------------------------ 窓帯 ------------------------------ */
  // 上段の外周に一周する暗いバンド → サイド/前後の窓が一続きで読める。
  // その後ろにボディ色のピラーを立てて窓を区切る。
  const bandY = 1.44, bandH = 0.45;
  g.add(mesh(box(1.452, bandH, 3.115), mGlass, { pos: [0, bandY, 0], name: 'window-band' }));
  // ピラー（A/B/C/D）左右
  const pillarZ = [1.29, 0.52, -0.42, -1.34];
  for (const z of pillarZ) {
    for (const s of [-1, 1]) {
      g.add(mesh(box(0.03, bandH + 0.02, 0.075), mBody, { pos: [s * 0.7225, bandY, z], name: 'pillar' }));
    }
  }
  // 前面：A ピラーは傾斜が欲しいので前面だけ少し手前に細い枠を添える（ルーフ前端）
  g.add(mesh(box(1.46, 0.05, 0.05), mBody, { pos: [0, bandY + bandH / 2 + 0.012, 1.55], name: 'roof-front-lip' }));
  // ガラスに映る空のハイライト（細い半透明の帯）
  for (const s of [-1, 1]) {
    g.add(mesh(box(0.004, 0.1, 2.4), MAT.paint('#dcebf4', { steps: 3, spec: 0.4, transparent: true, opacity: 0.22 }), { pos: [s * 0.727, bandY + 0.11, -0.1], name: 'glass-glint' }));
  }

  /* ------------------------------ タイヤ ------------------------------ */
  const wheelR = 0.27, wheelW = 0.15;
  for (const zc of [1.02, -1.02]) {
    for (const s of [-1, 1]) {
      const wx = s * 0.635;
      const tire = mesh(cyl(wheelR, wheelR, wheelW, 20), mTire, { pos: [wx, wheelR, zc], rot: [0, 0, 90 * D2R], name: 'tire' });
      g.add(tire);
      g.add(mesh(cyl(0.155, 0.155, 0.012, 16), mHub, { pos: [wx + s * (wheelW / 2 + 0.002), wheelR, zc], rot: [0, 0, 90 * D2R], name: 'hub' }));
      g.add(mesh(cyl(0.06, 0.06, 0.016, 10), mDark, { pos: [wx + s * (wheelW / 2 + 0.008), wheelR, zc], rot: [0, 0, 90 * D2R], name: 'hub-cap' }));
      // 泥よけ（タイヤ後方の小さなスプラッシュガード）
      g.add(mesh(box(0.05, 0.16, 0.2), mBodyLow, { pos: [s * 0.70, wheelR - 0.05, zc - 0.05], name: 'mud-guard' }));
    }
  }
  // ホイールアーチの陰（車体側の窪みを黒い帯で示す）
  for (const zc of [1.02, -1.02]) {
    for (const s of [-1, 1]) {
      const arch = mesh(tor(wheelR + 0.045, 0.035, 6, 14, Math.PI), mDark, { pos: [s * 0.728, wheelR + 0.02, zc], rot: [0, Math.PI / 2, 0] });
      arch.scale.set(1, 1, 0.55);
      g.add(arch);
    }
  }

  /* ------------------------------ 前面 ------------------------------ */
  const frontZ = 1.58;
  // バンパー
  g.add(mesh(rbox(1.46, 0.2, 0.14, 0.05, 2), mBodyLow, { pos: [0, 0.44, frontZ - 0.02], name: 'front-bumper' }));
  // グリル（細い黒帯）
  g.add(mesh(box(0.62, 0.075, 0.03), mDark, { pos: [0, 0.72, frontZ + 0.005], name: 'grill' }));
  g.add(mesh(box(0.64, 0.02, 0.035), mChrome, { pos: [0, 0.72, frontZ + 0.004], name: 'grill-trim' }));
  // ヘッドライト（左右の角丸スクエア）＋ 小さなウインカー
  for (const s of [-1, 1]) {
    g.add(mesh(rbox(0.3, 0.17, 0.05, 0.03, 2), mHead, { pos: [s * 0.5, 0.7, frontZ - 0.01], name: 'headlight' }));
    g.add(mesh(rbox(0.07, 0.1, 0.03, 0.012, 2), MAT.paint('#f1a23c', { steps: 3, spec: 0.3 }), { pos: [s * 0.675, 0.64, frontZ - 0.015], name: 'turn-signal' }));
  }
  // ナンバープレート（前面）
  g.add(mesh(box(0.33, 0.165, 0.02), mPlate, { pos: [0, 0.46, frontZ + 0.045], name: 'plate-front' }));
  {
    const tex = (TEX as any).signboard ? (TEX as any).signboard({ text: '桜 580', sub: 'さくら', bg: '#eceadf', fg: '#2e3a33', size: 150 }) : null;
    if (tex) {
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.15), new THREE.MeshBasicMaterial({ map: tex }));
      pm.position.set(0, 0.46, frontZ + 0.0565);
      g.add(pm);
    }
  }
  // ワイパー（1 本・運転席側）
  g.add(mesh(box(0.42, 0.018, 0.02), mDark, { pos: [-0.22, 1.13, frontZ - 0.03], rot: [-12 * D2R, 0, 8 * D2R], name: 'wiper' }));

  /* ------------------------------ 後面 ------------------------------ */
  const rearZ = -1.58;
  g.add(mesh(rbox(1.46, 0.2, 0.14, 0.05, 2), mBodyLow, { pos: [0, 0.44, rearZ + 0.02], name: 'rear-bumper' }));
  for (const s of [-1, 1]) {
    g.add(mesh(rbox(0.1, 0.34, 0.04, 0.02, 2), mTail, { pos: [s * 0.6, 0.74, rearZ + 0.015], name: 'tail-light' }));
  }
  g.add(mesh(box(0.33, 0.165, 0.02), mPlate, { pos: [0, 0.52, rearZ - 0.04], name: 'plate-rear' }));
  // テールゲートのハンドル
  g.add(mesh(box(0.28, 0.035, 0.03), mDark, { pos: [0, 0.96, rearZ - 0.005], name: 'tailgate-grip' }));

  /* ------------------------------ サイド ------------------------------ */
  for (const s of [-1, 1]) {
    // ドアノブ
    g.add(mesh(rbox(0.035, 0.045, 0.15, 0.012, 2), mDark, { pos: [s * 0.728, 1.02, 0.52], name: 'door-handle' }));
    // サイドミラー（ミラー＋アーム）
    g.add(mesh(box(0.04, 0.02, 0.02), mDark, { pos: [s * 0.75, 1.26, 1.22], name: 'mirror-arm' }));
    g.add(mesh(rbox(0.03, 0.14, 0.11, 0.02, 2), mDark, { pos: [s * 0.80, 1.28, 1.24], name: 'mirror' }));
    // サイドの小物：給油口の蓋
    g.add(mesh(box(0.004, 0.13, 0.13), mBodyLow, { pos: [s * 0.722, 0.62, -1.05], name: 'fuel-cap' }));
  }

  /* ------------------------------ 経年：泥・汚れ・褪せ ------------------------------ */
  for (const zc of [1.02, -1.02]) {
    for (const s of [-1, 1]) {
      weather(g, { w: 0.42, h: 0.3, pos: [s * 0.74, 0.4, zc + 0.24], kind: 'dirt', color: '#6a5a44', opacity: 0.5, seed: seed + 11 + zc * 10 + s * 3, density: 1.3, count: 2 });
    }
  }
  weather(g, { w: 0.7, h: 0.18, pos: [0, 0.35, rearZ + 0.04], kind: 'dirt', color: '#726450', opacity: 0.42, seed: seed + 31, count: 2 });
  weather(g, { w: 0.5, h: 0.05, pos: [0, 1.78, 0.10], kind: 'dirt', color: '#8c8574', opacity: 0.35, seed: seed + 32, count: 2 });   // 屋根の砂埃
  weather(g, { w: 0.3, h: 0.2, pos: [0.1, 0.62, frontZ - 0.005], kind: 'chip', color: '#8a8577', opacity: 0.45, seed: seed + 33, count: 3 });  // バンパーの虫汚れ

  return finish(g, { outline: 'thin' });
}

export default build;
